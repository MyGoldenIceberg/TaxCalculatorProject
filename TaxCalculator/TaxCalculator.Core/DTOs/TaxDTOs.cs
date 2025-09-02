using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TaxCalculator.Core.DTOs
{
    public record CalculateTaxRequest(decimal GrossAnnualSalary);

    public record TaxBreakdownItemDto(
        string BandName,
        int BandLower,
        int? BandUpper,
        int RatePercent,
        decimal BandPortion,
        decimal BandTax);

    public record CalculateTaxResponse(
        decimal GrossAnnual,
        decimal GrossMonthly,
        decimal NetAnnual,
        decimal NetMonthly,
        decimal AnnualTax,
        decimal MonthlyTax,
        IReadOnlyList<TaxBreakdownItemDto> Breakdown);

    public record UpsertTaxBandDto(string Name, int LowerLimit, int? UpperLimit, int RatePercent, bool IsActive);

    public record TaxBandReadDto(Guid Id, string Name, int LowerLimit, int? UpperLimit, int RatePercent, bool IsActive);
}
