using Microsoft.EntityFrameworkCore;
using TaxCalculator.Core.EntityFrameworkContext;
using TaxCalculator.Core.Models;
using TaxCalculator.Core.Repository.Interface;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TaxCalculator.Core.Repository
{
    public class Repository<T> : IRepository<T> where T : BaseEntity
    {
        protected readonly ApplicationDbContext _context;
        protected readonly DbSet<T> _dbSet;

        public Repository(ApplicationDbContext context)
        {
            _context = context;
            _dbSet = context.Set<T>();
        }

        public virtual async Task<IEnumerable<T>> GetAllAsync()
        {
            return await _dbSet.AsNoTracking().ToListAsync();
        }

        public virtual async Task<T?> GetByIdAsync(Guid id)
        {
            return await _dbSet.FirstOrDefaultAsync(x => x.Id == id);
        }

        public virtual async Task AddAsync(T entity)
        {
            entity.CreatedOn = DateTime.UtcNow;
            await _dbSet.AddAsync(entity);
        }

        public virtual void Add(T entity)
        {
            entity.CreatedOn = DateTime.UtcNow;
            _dbSet.Add(entity);
        }

        public virtual void Update(T entity)
        {
            entity.UpdatedOn = DateTime.UtcNow;
            _dbSet.Update(entity);
        }

        public virtual void Remove(T entity)
        {
            _dbSet.Remove(entity);
        }

        public virtual IQueryable<T> Query()
        {
            return _dbSet.AsQueryable();
        }
    }
}
