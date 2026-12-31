using ShopPos.Application;
namespace ShopPos.UnitTests;
public class GridQueryTests
{
    [Fact]
    public void ValidateGrid()
    {
        Assert.Throws<ApiError>(() => new GridQuery { Sort = "email" }.Check("userName"));
        Assert.Throws<ApiError>(() => new GridQuery { Direction = "up" }.Check("name"));
        Assert.Equal("test", new GridQuery { Q = " Test " }.Term);
        Assert.Throws<ApiError>(() => new ListRequest("users.view", 0).Slice(new[]{1}.AsQueryable()));
        Assert.Equal(50, new ListRequest("users.view").PageSize);
    }
}
