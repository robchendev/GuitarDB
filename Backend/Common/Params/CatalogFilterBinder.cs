using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace Backend.Common.Params;

internal sealed class CatalogFilterBinder : IModelBinder
{
  public Task BindModelAsync(ModelBindingContext context)
  {
    var value = context.ValueProvider.GetValue(context.ModelName);
    if (value == ValueProviderResult.None)
      return Task.CompletedTask;

    context.ModelState.SetModelValue(context.ModelName, value);
    if (value.Length == 1 && CatalogFilterGroup.TryParse(value.FirstValue, value.Culture, out var group))
      context.Result = ModelBindingResult.Success(group);
    else
      context.ModelState.TryAddModelError(context.ModelName, "Invalid catalog filter tree.");

    return Task.CompletedTask;
  }
}
