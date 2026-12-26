using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using Backend.Enums;

namespace Backend.DTOs;

public sealed class GuitarCreateRevisionDtoJsonConverter : JsonConverter<GuitarCreateRevisionDto>
{
  public override GuitarCreateRevisionDto Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
  {
    JsonObject input;
    JsonNode? discriminator;
    try
    {
      input = JsonNode.Parse(ref reader) as JsonObject
        ?? throw new JsonException("Guitar revision content must be an object.");
      if (!input.Remove("guitarType", out discriminator))
        throw new JsonException("A numeric guitarType is required.");
    }
    catch (ArgumentException exception)
    {
      throw new JsonException("Guitar revision fields must be unique.", exception);
    }
    if (discriminator is not JsonValue value || !value.TryGetValue<int>(out var guitarType))
      throw new JsonException("A numeric guitarType is required.");
    var inputType = (GuitarType)guitarType switch
    {
      GuitarType.Acoustic => typeof(AcousticGuitarCreateRevisionDto),
      GuitarType.Classical => typeof(ClassicalGuitarCreateRevisionDto),
      GuitarType.SolidBodyElectric => typeof(SolidBodyElectricGuitarCreateRevisionDto),
      GuitarType.HollowOrSemiHollowElectric => typeof(HollowOrSemiHollowElectricGuitarCreateRevisionDto),
      _ => throw new JsonException("Invalid guitarType.")
    };
    return (GuitarCreateRevisionDto?)input.Deserialize(inputType, options)
      ?? throw new JsonException("Guitar revision content is required.");
  }

  public override void Write(Utf8JsonWriter writer, GuitarCreateRevisionDto value, JsonSerializerOptions options)
  {
    var content = JsonSerializer.SerializeToElement(value, value.GetType(), options);
    writer.WriteStartObject();
    writer.WriteNumber("guitarType", (int)value.GuitarType);
    foreach (var property in content.EnumerateObject())
      property.WriteTo(writer);
    writer.WriteEndObject();
  }
}
