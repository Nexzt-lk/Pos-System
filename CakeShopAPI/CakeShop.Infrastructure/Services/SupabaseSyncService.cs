using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text.Json;
using CakeShop.Application.Interfaces;
using Microsoft.Extensions.Configuration;

namespace CakeShop.Infrastructure.Services;

// Retains the existing API contract; only immutable database backup files are uploaded.
public sealed class SupabaseSyncService : ISyncService
{
    private readonly IBackupService _backup;
    private readonly IConfiguration _config;
    private readonly HttpClient _http;
    private readonly IOperationalStatus _status;
    private static readonly SemaphoreSlim Gate = new(1, 1);
    public SupabaseSyncService(IBackupService backup, IConfiguration config, HttpClient http, IOperationalStatus status)
    { _backup = backup; _config = config; _http = http; _status = status; }
    private bool Enabled => bool.TryParse(_config["Supabase:Enabled"], out var enabled) && enabled;
    public Task<SyncStatusDto> GetSyncStatusAsync()
    {
        var operation = _status.Get("sync");
        return Task.FromResult(new SyncStatusDto { IsCloudConnected = Enabled && operation.State == "succeeded",
            Operation = operation, LastSyncTime = operation.LastSuccess, CloudUrl = _config["Supabase:Url"] });
    }
    public async Task<int> SyncPendingLocalQueueAsync()
    {
        if (!Enabled) { _status.Update("sync", "disabled", "Cloud backups are temporarily disconnected."); return 0; }
        await Gate.WaitAsync();
        try
        {
            _status.Update("sync", "running");
            var url = _config["Supabase:Url"]?.TrimEnd('/');
            var key = _config["Supabase:SecretKey"] ?? "";
            var installation = _config["Backup:CloudInstallationId"];
            if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme != "https" || !string.IsNullOrEmpty(uri.UserInfo) ||
                uri.AbsolutePath != "/" || !string.IsNullOrEmpty(uri.Query) || !string.IsNullOrEmpty(uri.Fragment) ||
                !key.StartsWith("sb_secret_", StringComparison.Ordinal) || !Guid.TryParse(installation, out _))
                throw new InvalidOperationException("Server cloud backup requires HTTPS, a server-only secret key, and a stable installation UUID.");
            var backup = await _backup.RunBackupAsync();
            string sha;
            using (var stream = File.OpenRead(backup.FilePath)) sha = Convert.ToHexString(SHA256.HashData(stream)).ToLowerInvariant();
            var metadata = JsonSerializer.Serialize(new {format=1,timestamp=backup.CreatedAt.ToString("O"),sha256=sha,size=backup.SizeBytes});
            await File.WriteAllTextAsync(backup.FilePath + ".json.tmp", metadata);
            File.Move(backup.FilePath + ".json.tmp", backup.FilePath + ".json", true);
            foreach (var suffix in new[] { "", ".json" })
            {
                using var request = new HttpRequestMessage(HttpMethod.Post, url + "/storage/v1/object/pos-backups/server/" + installation + "/" + backup.FileName + suffix);
                request.Headers.Add("apikey", key);
                request.Headers.Add("x-upsert", "false");
                request.Content = new StreamContent(File.OpenRead(backup.FilePath + suffix));
                request.Content.Headers.ContentType = new MediaTypeHeaderValue(suffix.Length == 0 ? "application/octet-stream" : "application/json");
                using var timeout = new CancellationTokenSource(TimeSpan.FromMinutes(2));
                using var response = await _http.SendAsync(request, timeout.Token);
                response.EnsureSuccessStatusCode();
            }
            _status.Update("sync", "succeeded");
            return 1;
        }
        catch
        {
            _status.Update("sync", "failed", "Cloud backup failed. The local backup is retained; check connectivity, credentials and bucket permissions.");
            throw;
        }
        finally { Gate.Release(); }
    }
}
