namespace ShopPos.Api;

public record TreeInput(PageDto[] Pages);
[ApiController, Route("api/v1/pages"), Authorize(Policy = "live")]
public class PagesController(ISender sender) : ControllerBase
{
    [HttpGet]
    public Task<object> Read([FromQuery] GridQuery filters, int page = 1, int pageSize = 50) => sender.Send(new ListRequest("pages.manage", page, pageSize, Criteria: filters.Language(Request.Headers.AcceptLanguage.ToString())));
    [HttpGet("{id:guid}")]
    public Task<object> Detail(Guid id) => sender.Send(new PageDetailQuery(id));
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateOne(Guid id, PageDto input)
    {
        await sender.Send(new ReplacePages([input], id));
        return NoContent();
    }
    [HttpPut]
    public async Task<IActionResult> Update(TreeInput input)
    {
        await sender.Send(new ReplacePages(input.Pages));
        return NoContent();
    }
}

