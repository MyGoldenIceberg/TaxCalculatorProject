using Microsoft.Extensions.DependencyInjection;
using TaxCalculator.Core.EntityFrameworkContext;
using TaxCalculator.Core.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TaxCalculator.Core.Helpers
{
    public static class SeedData
    {
        public static async Task InitializeAsync(IServiceProvider serviceProvider)
        {
            using var scope = serviceProvider.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

            if (!context.Roles.Any())
            {
                var adminRole = new Role { Id = Guid.NewGuid(), Name = "Admin" };
                var userRole = new Role { Id = Guid.NewGuid(), Name = "User" };

                var permissions = new[]
                {
                    new Permission { Id = Guid.NewGuid(), Name = "CanManageUsers" },
                    new Permission { Id = Guid.NewGuid(), Name = "CanViewDashboard" }
                };

                context.Roles.AddRange(adminRole, userRole);
                context.Permissions.AddRange(permissions);

                context.RolePermissions.Add(new RolePermission
                {
                    RoleId = adminRole.Id,
                    PermissionId = permissions[0].Id
                });

                context.RolePermissions.Add(new RolePermission
                {
                    RoleId = adminRole.Id,
                    PermissionId = permissions[1].Id
                });

                await context.SaveChangesAsync();
            }
        }
    }
}
