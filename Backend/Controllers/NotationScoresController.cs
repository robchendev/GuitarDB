using System.IO.Compression;
using Backend.Extensions;
using Backend.Services;
using Backend.Services.Notation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Net.Http.Headers;

namespace Backend.Controllers;

[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class NotationScoresController(NotationScoreService scores) : BaseApiController
{
  [Authorize, HttpPost]
  [RequestSizeLimit(NotationImporter.MaxUploadBytes + 65536)]
  [RequestFormLimits(MultipartBodyLengthLimit = NotationImporter.MaxUploadBytes + 65536)]
  public async Task<IActionResult> Create([FromForm] IFormFile file, CancellationToken ct)
    => (await scores.CreateAsync(file, Actor, ct)).ToActionResult();

  [AllowAnonymous, HttpGet("{id:guid}")]
  public async Task<IActionResult> Get(Guid id, CancellationToken ct)
  {
    var score = await scores.GetAsync(id, Actor, ct);
    if (score == null) return NotFound("Notation score not found.");
    Response.Headers.Vary = "Accept-Encoding, Authorization";
    var values = Request.Headers.AcceptEncoding.OfType<string>().Where(value => !string.IsNullOrWhiteSpace(value)).ToArray();
    IList<StringWithQualityHeaderValue> encodings = [];
    if (values.Length > 0)
    {
      if (!StringWithQualityHeaderValue.TryParseList(values, out var parsed))
        return BadRequest("Invalid Accept-Encoding header.");
      encodings = parsed;
    }
    double? Quality(string name) => encodings.Where(value =>
      string.Equals(value.Value.Value, name, StringComparison.OrdinalIgnoreCase))
      .Select(value => (double?)(value.Quality ?? 1)).Max();
    var wildcard = Quality("*");
    var gzipQuality = Quality("gzip") ?? wildcard ?? 0;
    var identityQuality = Quality("identity") ?? (wildcard == 0 ? 0 : 1);
    const string contentType = "application/vnd.guitardb.notation+json;version=1;charset=utf-8";
    if (gzipQuality > 0 && gzipQuality >= identityQuality)
    {
      Response.Headers.ContentEncoding = "gzip";
      return File(score.CompressedData, contentType);
    }
    if (identityQuality <= 0) return StatusCode(StatusCodes.Status406NotAcceptable);
    using var input = new MemoryStream(score.CompressedData, false);
    using var gzip = new GZipStream(input, CompressionMode.Decompress);
    using var output = new MemoryStream(score.UncompressedBytes);
    await gzip.CopyToAsync(output, ct);
    return File(output.ToArray(), contentType);
  }
}
