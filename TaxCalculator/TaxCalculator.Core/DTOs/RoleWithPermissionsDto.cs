using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TaxCalculator.Core.DTOs
{
    public class RoleWithPermissionsDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = default!;
        public List<PermissionDto> Permissions { get; set; } = [];
    }
}
