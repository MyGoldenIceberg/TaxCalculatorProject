using AutoMapper;
using Microsoft.EntityFrameworkCore;
using TaxCalculator.Core.DTOs;
using TaxCalculator.Core.Helpers;
using TaxCalculator.Core.Models;
using TaxCalculator.Core.Repository;
using TaxCalculator.Core.Repository.Interface;
using TaxCalculator.Core.Services.Interface;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;

namespace TaxCalculator.Core.Services
{
    public class UserService : Service<User>, IUserService
    {
        private new readonly IUnitOfWork _unitOfWork;
        public UserService(IUnitOfWork unitOfWork) : base(unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        public User? GetByUsername(string username)
        {
            return Query()
                .FirstOrDefault(u => u.UserName.ToLower() == username.ToLower());
        }

        
        public async Task RegisterUserAsync(UserRegistrationDto dto)
        {
            var exists = await Query().AnyAsync(u => u.UserName == dto.Username);
            if (exists)
                throw new Exception("Username already exists");


            var roleRepo = _unitOfWork.GetRepository<Role>();

            var roleExists = roleRepo.Query().Where(r => r.Id == dto.RoleId).FirstOrDefault();
            if (roleExists is null)
                throw new Exception("Invalid role ID");

            var newUser = new User
            {
                UserName = dto.Username,
                Email = dto.Email,
                PasswordHash =  HashPassword(dto.Password),
            };

            try
            {

                await _unitOfWork.GetRepository<User>().AddAsync(newUser);

                roleExists.Users.Add(newUser);
                roleRepo.Update(roleExists);
                await _unitOfWork.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                throw new Exception("Error creating user: " + ex.Message);
            }
        }


        private string HashPassword(string password)
        {
            return BCrypt.Net.BCrypt.HashPassword(password);
        }
    }
}
