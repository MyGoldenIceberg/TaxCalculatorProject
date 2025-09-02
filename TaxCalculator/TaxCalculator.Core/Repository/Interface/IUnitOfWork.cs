using TaxCalculator.Core.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TaxCalculator.Core.Repository.Interface
{
    public interface IUnitOfWork : IDisposable
    {
        IRepository<T> GetRepository<T>() where T : BaseEntity;
        Task ExecuteInTransactionAsync(Func<CancellationToken, Task> action, CancellationToken ct);
        Task<int> SaveChangesAsync();
    }
}
