using CakeShop.Application.Interfaces;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace CakeShop.Infrastructure.Services;

public class ScheduledSyncService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<ScheduledSyncService> _logger;
    private readonly TimeSpan _syncInterval = TimeSpan.FromHours(6);

    public ScheduledSyncService(IServiceProvider serviceProvider, ILogger<ScheduledSyncService> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("[SyncEngine] Cloud Backup Worker started (Interval: {Interval}s)", _syncInterval.TotalSeconds);

        // Initial brief delay before starting first sync
        await Task.Delay(TimeSpan.FromSeconds(10), stoppingToken);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _serviceProvider.CreateScope();
                var syncService = scope.ServiceProvider.GetRequiredService<ISyncService>();
                
                var syncedCount = await syncService.SyncPendingLocalQueueAsync();
                if (syncedCount > 0)
                {
                    _logger.LogInformation("[SyncEngine] Auto-synced {Count} database backup files to Supabase Storage", syncedCount);
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Background sync cycle failed");
                _serviceProvider.GetRequiredService<IOperationalStatus>().Update("sync", "failed", "Background sync failed. Check the server log.");
            }

            try
            {
                await Task.Delay(_syncInterval, stoppingToken);
            }
            catch (TaskCanceledException)
            {
                break;
            }
        }

        _logger.LogInformation("[SyncEngine] Supabase Background Sync Worker stopped.");
    }
}
