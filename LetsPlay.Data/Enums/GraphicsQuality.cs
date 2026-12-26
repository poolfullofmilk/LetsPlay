using System.Text.Json.Serialization;

namespace LetsPlay.Data.Enums;

[JsonConverter(typeof(JsonStringEnumConverter<GraphicsQuality>))]
public enum GraphicsQuality
{
    Low,
    Medium,
    Maximum,
}
