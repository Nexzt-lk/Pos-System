using System.Text;
using System.Text.RegularExpressions;

namespace CakeShop.Application.Services;

public static class NameFormatter
{
    public static string Format(string value)
    {
        var compact = Regex.Replace(value.Normalize(NormalizationForm.FormC).Trim(), @"\s+", " ");
        var lower = compact.ToLowerInvariant();
        return Regex.Replace(lower, @"(^|[\s\-/])\p{L}", match => match.Value.ToUpperInvariant());
    }
}
