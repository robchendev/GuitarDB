using System.IO.Compression;
using System.Text;

namespace Backend.Common;

public static class GzipText
{
  public static byte[] Compress(string value)
  {
    using var output = new MemoryStream();
    using (var gzip = new GZipStream(output, CompressionLevel.Optimal, leaveOpen: true))
      gzip.Write(Encoding.UTF8.GetBytes(value));
    return output.ToArray();
  }

  public static string Decompress(byte[] value)
  {
    using var input = new MemoryStream(value);
    using var gzip = new GZipStream(input, CompressionMode.Decompress);
    using var output = new MemoryStream();
    gzip.CopyTo(output);
    return Encoding.UTF8.GetString(output.ToArray());
  }
}
