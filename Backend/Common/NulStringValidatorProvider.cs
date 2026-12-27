using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;

namespace Backend.Common;

public sealed class NulStringValidatorProvider : IModelValidatorProvider
{
  private static readonly IModelValidator Validator = new NulStringValidator();

  public void CreateValidators(ModelValidatorProviderContext context)
  {
    if (context.ModelMetadata.ModelType != typeof(string)) return;
    context.Results.Add(new ValidatorItem
    {
      Validator = Validator,
      IsReusable = true
    });
  }

  private sealed class NulStringValidator : IModelValidator
  {
    public IEnumerable<ModelValidationResult> Validate(ModelValidationContext context)
    {
      if (context.Model is string text && text.Contains('\0'))
        yield return new ModelValidationResult(null, "Text cannot contain NUL characters.");
    }
  }
}
