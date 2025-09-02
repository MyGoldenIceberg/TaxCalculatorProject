using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TaxCalculator.Core.Models;
using TaxCalculator.Core.Services;

namespace TaxCalculator.Test
{
    public class TaxesCalculatorTests
    {
        private static TaxBand Band(string name, int lower, int? upper, int rate, bool active = true) =>
           new TaxBand
           {
               Id = Guid.NewGuid(),
               Name = name,
               LowerLimit = lower,
               UpperLimit = upper,
               RatePercent = rate,
               IsActive = active
           };

        [Fact]
        public void Unordered_Bands_Are_Handled_And_Totals_Are_Correct()
        {
            // Arrange
            var calc = new TaxesCalculator();
            var gross = 90_000m;
            // Intentionally unordered
            var bands = new List<TaxBand>
            {
                Band("Middle", 50_000, 100_000, 20),
                Band("Top",    100_000, null, 30),
                Band("Base",   0,       50_000, 10)
            };

            var r = calc.Calculate(gross, bands);

            // Totals
            Assert.Equal(90_000m, r.GrossAnnual);
            Assert.Equal(7_500.00m, r.GrossMonthly);
            Assert.Equal(13_000m, r.AnnualTax);
            Assert.Equal(1_083.33m, r.MonthlyTax);
            Assert.Equal(77_000m, r.NetAnnual);
            Assert.Equal(6_416.67m, r.NetMonthly);

            // Breakdown order (sorted by LowerLimit internally)
            Assert.Equal(new[] { "Base", "Middle", "Top" }, r.Breakdown.Select(b => b.BandName).ToArray());

            // First four fields are exactly what you pass in when building rows
            Assert.Equal(0, r.Breakdown[0].BandLower);
            Assert.Equal(50_000, r.Breakdown[0].BandUpper);
            Assert.Equal(10, r.Breakdown[0].RatePercent);

            Assert.Equal(50_000, r.Breakdown[1].BandLower);
            Assert.Equal(100_000, r.Breakdown[1].BandUpper);
            Assert.Equal(20, r.Breakdown[1].RatePercent);

            Assert.Equal(100_000, r.Breakdown[2].BandLower);
            Assert.Null(r.Breakdown[2].BandUpper);
            Assert.Equal(30, r.Breakdown[2].RatePercent);
        }

        [Fact]
        public void Contiguous_Tiers_Happy_Path_Totals()
        {
            var calc = new TaxesCalculator();
            var gross = 90_000m;

            var bands = new List<TaxBand>
            {
                Band("Base",   0,       50_000, 10),
                Band("Middle", 50_000, 100_000, 20),
                Band("Top",    100_000, null,   30),
            };

            var r = calc.Calculate(gross, bands);

            Assert.Equal(90_000m, r.GrossAnnual);
            Assert.Equal(7_500.00m, r.GrossMonthly);
            Assert.Equal(13_000m, r.AnnualTax);
            Assert.Equal(1_083.33m, r.MonthlyTax);
            Assert.Equal(77_000m, r.NetAnnual);
            Assert.Equal(6_416.67m, r.NetMonthly);

            Assert.Equal(new[] { "Base", "Middle", "Top" }, r.Breakdown.Select(b => b.BandName).ToArray());
        }

        [Fact]
        public void OpenEnded_Single_Band_Is_Flat_Rate()
        {
            var calc = new TaxesCalculator();
            var gross = 120_000m;
            var bands = new List<TaxBand> { Band("Flat 15%", 0, null, 15) };

            var r = calc.Calculate(gross, bands);

            Assert.Equal(120_000m, r.GrossAnnual);
            Assert.Equal(10_000m, r.GrossMonthly);
            Assert.Equal(18_000m, r.AnnualTax);
            Assert.Equal(1_500m, r.MonthlyTax);
            Assert.Equal(102_000m, r.NetAnnual);
            Assert.Equal(8_500m, r.NetMonthly);

            Assert.Single(r.Breakdown);
            Assert.Equal("Flat 15%", r.Breakdown[0].BandName);
            Assert.Equal(0, r.Breakdown[0].BandLower);
            Assert.Null(r.Breakdown[0].BandUpper);
            Assert.Equal(15, r.Breakdown[0].RatePercent);
        }

        [Fact]
        public void Exact_Band_Boundary_Taxes_Only_Lower_Tier()
        {
            var calc = new TaxesCalculator();
            var gross = 50_000m;
            var bands = new List<TaxBand>
            {
                Band("Base",   0,       50_000, 10),
                Band("Middle", 50_000, 100_000, 20),
                Band("Top",    100_000, null,   30)
            };

            var r = calc.Calculate(gross, bands);

            // Base taxed, others zero by formula
            Assert.Equal(5_000m, r.AnnualTax);
            Assert.Equal(416.67m, r.MonthlyTax);
            Assert.Equal(45_000m, r.NetAnnual);
            Assert.Equal(3_750.00m, r.NetMonthly);

            // And the rows reflect the tiers you passed
            Assert.Equal(new[] { "Base", "Middle", "Top" }, r.Breakdown.Select(b => b.BandName).ToArray());
        }

        [Fact]
        public void Gaps_Between_Bands_Are_Untaxed_But_Totals_Still_Right()
        {
            var calc = new TaxesCalculator();
            var gross = 25_000m;

            var bands = new List<TaxBand>
            {
                Band("Band1", 0, 10_000, 10),
                // Gap 10,000..20,000 (untaxed by your formula)
                Band("Band2", 20_000, null, 20)
            };

            // Expected: Band1 tax = 1,000; Band2 tax = 1,000; total = 2,000
            var r = calc.Calculate(gross, bands);

            Assert.Equal(2_000m, r.AnnualTax);
            Assert.Equal(166.67m, r.MonthlyTax);
            Assert.Equal(23_000m, r.NetAnnual);
            Assert.Equal(1_916.67m, r.NetMonthly);

            Assert.Equal(new[] { "Band1", "Band2" }, r.Breakdown.Select(b => b.BandName).ToArray());
        }

        [Fact]
        public void Empty_Bands_Produces_Zero_Tax()
        {
            var calc = new TaxesCalculator();
            var gross = 80_000m;

            var r = calc.Calculate(gross, Array.Empty<TaxBand>());

            Assert.Equal(0m, r.AnnualTax);
            Assert.Equal(0m, r.MonthlyTax);
            Assert.Equal(gross, r.NetAnnual);
            Assert.Equal(Math.Round(gross / 12m, 2, MidpointRounding.AwayFromZero), r.NetMonthly);
            Assert.Empty(r.Breakdown);
        }

        [Fact]
        public void Negative_Gross_Clamps_All_Tax_To_Zero()
        {
            var calc = new TaxesCalculator();
            var gross = -10_000m;

            var bands = new List<TaxBand>
            {
                Band("Any", 0, 50_000, 10),
                Band("Open", 50_000, null, 20)
            };

            var r = calc.Calculate(gross, bands);

            Assert.Equal(0m, r.AnnualTax);
            Assert.Equal(0m, r.MonthlyTax);
            Assert.Equal(-10_000m, r.NetAnnual);
            Assert.Equal(Math.Round(-10_000m / 12m, 2, MidpointRounding.AwayFromZero), r.NetMonthly);

            // Still returns rows with your first four fields intact
            Assert.Equal(new[] { "Any", "Open" }, r.Breakdown.Select(b => b.BandName).ToArray());
        }

        [Fact]
        public void Monthly_Rounding_Is_AwayFromZero_For_Gross_And_Tax()
        {
            var calc = new TaxesCalculator();

            // Case 1: GrossMonthly rounding: 0.06 / 12 = 0.005 -> 0.01 (AwayFromZero)
            var r1 = calc.Calculate(0.06m, new List<TaxBand>());
            Assert.Equal(0.01m, r1.GrossMonthly);
            Assert.Equal(0.01m, r1.NetMonthly); // no tax

            // Case 2: MonthlyTax rounding: AnnualTax=0.06 => 0.06/12 = 0.005 -> 0.01
            var bands = new List<TaxBand> { Band("Tiny", 0, null, 10) };
            var r2 = calc.Calculate(0.6m, bands);
            Assert.Equal(0.06m, r2.AnnualTax);
            Assert.Equal(0.01m, r2.MonthlyTax);
        }
    }
}
