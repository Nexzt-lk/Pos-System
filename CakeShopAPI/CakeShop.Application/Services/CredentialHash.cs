using System.Security.Cryptography;
using System.Text.RegularExpressions;
namespace CakeShop.Application.Services;
public static class CredentialHash
{
    public const int Iterations = 600000;
    private static readonly Regex Pattern = new(@"^pbkdf2-sha256\$(600000|[7-9]\d{5}|1000000)\$([0-9a-f]{32})\$([0-9a-f]{64})$", RegexOptions.CultureInvariant);
    private static readonly string Dummy = Hash(Convert.ToHexString(RandomNumberGenerator.GetBytes(32)));
    public static bool IsHash(string? value) => value != null && value == value.Trim() && Pattern.IsMatch(value);
    public static string Hash(string input)
    {
        var salt = RandomNumberGenerator.GetBytes(16);
        var key = Rfc2898DeriveBytes.Pbkdf2(input, salt, Iterations, HashAlgorithmName.SHA256, 32);
        return $"pbkdf2-sha256${Iterations}${Convert.ToHexString(salt).ToLowerInvariant()}${Convert.ToHexString(key).ToLowerInvariant()}";
    }
    public static bool Verify(string input, string? stored)
    {
        var valid = IsHash(stored);
        var parts = (valid ? stored! : Dummy).Split('$');
        var actual = Rfc2898DeriveBytes.Pbkdf2(input, Convert.FromHexString(parts[2]), int.Parse(parts[1]), HashAlgorithmName.SHA256, 32);
        return CryptographicOperations.FixedTimeEquals(actual, Convert.FromHexString(parts[3])) && valid;
    }
}
