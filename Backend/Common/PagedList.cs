using Microsoft.EntityFrameworkCore;

namespace Backend.Common;

public class PagedList<T> : List<T>
{
  public PagedList(IEnumerable<T> items, int count, int page, int pageSize)
  {
    ArgumentOutOfRangeException.ThrowIfLessThan(page, 1);
    ArgumentOutOfRangeException.ThrowIfLessThan(pageSize, 1);
    CurrentPage = page;
    TotalPages = (int)Math.Ceiling(count / (double)pageSize);
    PageSize = pageSize;
    TotalCount = count;
    AddRange(items);
  }

  public int CurrentPage { get; set; }
  public int TotalPages { get; set; }
  public int PageSize { get; set; }
  public int TotalCount { get; set; }

  public static async Task<PagedList<T>> CreateAsync(
    IQueryable<T> source,
    int page,
    int pageSize,
    CancellationToken cancellationToken = default
  )
  {
    ArgumentOutOfRangeException.ThrowIfLessThan(page, 1);
    ArgumentOutOfRangeException.ThrowIfLessThan(pageSize, 1);
    var count = await source.CountAsync(cancellationToken);
    var offset = ((long)page - 1) * pageSize;
    var items = offset >= count
      ? []
      : await source.Skip((int)offset).Take(pageSize).ToListAsync(cancellationToken);

    return new PagedList<T>(items, count, page, pageSize);
  }
}
