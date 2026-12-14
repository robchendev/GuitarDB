using System.Text.Json.Serialization;

namespace Backend.Enums;

[JsonConverter(typeof(JsonStringEnumConverter<PickupType>))]
public enum PickupType
{
  Piezo,
  Transducer,
  Magnetic,
  Microphone,
  Other
}
