using TaxCalculator.Core.DTOs;
using TaxCalculator.Core.Helpers;
using TaxCalculator.Core.Models;
using TaxCalculator.Core.Repository.Interface;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TaxCalculator.Core.Services.Interface
{
    public interface IUserService : IService<User>
    {
        User? GetByUsername(string username);
        Task RegisterUserAsync(UserRegistrationDto dto);
    }
}
