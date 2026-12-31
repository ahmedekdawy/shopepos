namespace ShopPos.Api;

[ApiController, Route("api/v1"), Authorize(Policy = "live")]
public class RolesController(ISender sender) : ControllerBase
{
    [HttpGet("permissions")]
    public Task<object> Catalog([FromQuery] GridQuery filters, int page = 1, int pageSize = 50) => sender.Send(new ListRequest("roles.view", page, pageSize, Criteria: filters.Language(Request.Headers.AcceptLanguage.ToString())));
    [HttpGet("roles")]
    public Task<object> Roles([FromQuery] GridQuery filters, int page = 1, int pageSize = 50) => sender.Send(new ListRequest("roles.view", page, pageSize, Guid.Empty, Criteria: filters.Language(Request.Headers.AcceptLanguage.ToString())));
    [HttpGet("roles/{id:guid}")]
    public Task<object> Detail(Guid id) => sender.Send(new RoleDetailQuery(id));
    [HttpPost("roles")]
    public async Task<IActionResult> Create(Names input) => StatusCode(201, new { id = await sender.Send(new RoleChange(null, input, null)) });
    [HttpPatch("roles/{id:guid}")]
    public async Task<IActionResult> Edit(Guid id, Names input)
    {
        await sender.Send(new RoleChange(id, input, null));
        return NoContent();
    }
    [HttpPut("roles/{id:guid}/grants")]
    public async Task<IActionResult> Assign(Guid id, GrantList input)
    {
        await sender.Send(new RoleChange(id, null, input.Grants, input.ExpectedGrants));
        return NoContent();
    }
}
public record GrantList(GrantInput[] Grants, GrantInput[]? ExpectedGrants = null);
