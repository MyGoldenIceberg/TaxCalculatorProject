using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TaxCalculator.Core.DTOs
{
    public record UpsertBandSetDto(IReadOnlyList<UpsertBandSetEntry> Bands);

    public record UpsertBandSetEntry(
        Guid? Id,            
        string Name,
        int LowerLimit,
        int? UpperLimit,     
        int RatePercent,
        bool IsActive        
    );
}
