using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TaxCalculator.Core.Models
{
    public sealed class TaxBand : BaseEntity
    {
        public string Name { get; set; } = default!;
        /// <summary>Inclusive lower bound (integer pounds).</summary>
        public int LowerLimit { get; set; }
        /// <summary>Exclusive upper bound (integer pounds). Null => open-ended.</summary>
        public int? UpperLimit { get; set; }
        public int RatePercent { get; set; }
        public bool IsActive { get; set; } = true;
    }
}
