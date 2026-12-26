using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;

namespace Ned.API.Tests.Sync;

/// <summary>
/// Exercises the API the way the phones' sync engine does: push upserts in a <c>$batch</c>
/// (PATCH first, POST the ones that 404), then pull everything modified since a cursor.
/// </summary>
[Collection(nameof(NedApiFactory))]
public class SyncTests(NedApiFactory api)
{
    const string EventFields = "Guid,Type,Start,End,IsNight,SleepLocation,ModifiedAt,Deleted,LoggedBy";
    readonly CancellationToken cancel = TestContext.Current.CancellationToken;

    [Fact]
    public async Task SleepLoggedOnOnePhone_AndDeletedLater_ReachesTheOtherPhone()
    {
        var john = await api.SignInAsync("John", "Dev-john-1");
        var jane = await api.SignInAsync("Jane", "Dev-jane-1");
        var sleepGuid = Guid.NewGuid();
        var sleep = new JsonObject
        {
            ["Type"] = "Sleep",
            ["Start"] = "2026-10-10T23:05:00Z",
            ["IsNight"] = true,
            ["SleepLocation"] = "Crib",
            ["LoggedBy"] = "John"
        };

        var patchStatus = await SendBatchAsync(john, "PATCH", $"Event({sleepGuid})", sleep);
        Assert.Equal(HttpStatusCode.NotFound, patchStatus);
        var postStatus = await SendBatchAsync(john, "POST", "Event", WithGuid(sleep, sleepGuid));
        Assert.Equal(HttpStatusCode.OK, postStatus);

        var firstPull = await PullEventsAsync(jane, "2000-01-01T00:00:00Z");
        var pulled = Assert.Single(firstPull, e => e["Guid"]!.GetValue<Guid>() == sleepGuid);
        Assert.Equal("Crib", pulled["SleepLocation"]!.GetValue<string>());
        Assert.False(pulled["Deleted"]!.GetValue<bool>());
        var cursor = pulled["ModifiedAt"]!.GetValue<string>();

        var delete = new JsonObject { ["Deleted"] = true, ["ModifiedAt"] = "2000-01-01T00:00:00Z" };
        Assert.Equal(HttpStatusCode.OK, await SendBatchAsync(john, "PATCH", $"Event({sleepGuid})", delete));

        var secondPull = await PullEventsAsync(jane, cursor);
        var deleted = Assert.Single(secondPull, e => e["Guid"]!.GetValue<Guid>() == sleepGuid);
        Assert.True(deleted["Deleted"]!.GetValue<bool>());
        Assert.True(deleted["ModifiedAt"]!.GetValue<DateTimeOffset>() > DateTimeOffset.Parse(cursor),
            "The server stamps ModifiedAt on every save and ignores the value a phone sends.");
    }

    [Fact]
    public async Task EverySyncedTable_AcceptsPhoneUpserts()
    {
        var jane = await api.SignInAsync("Jane", "Dev-jane-1");
        var rows = new (string EntitySet, JsonObject Body)[]
        {
            ("Growth", new JsonObject { ["MeasuredAt"] = "2026-09-18T14:00:00Z", ["WeightKg"] = 6.917, ["HeadCm"] = 43.18 }),
            ("Food", new JsonObject { ["Name"] = $"Mango {Guid.NewGuid():N}", ["Category"] = "Fruit", ["UseCount"] = 1 }),
            ("Settings", new JsonObject { ["NapsPerDay"] = 2, ["NapWakeWindowMinutes"] = 150, ["TrackDiapers"] = true, ["WaterOz"] = 24 }),
            ("Event", new JsonObject { ["Type"] = "Solids", ["Start"] = "2026-09-20T16:30:00Z", ["Foods"] = "Cereal\nPear" }),
            ("Event", new JsonObject { ["Type"] = "Diaper", ["Start"] = "2026-09-20T17:00:00Z", ["DiaperKind"] = "Both" }),
            ("Event", new JsonObject { ["Type"] = "Water", ["Start"] = "2026-09-20T17:05:00Z", ["BottleOz"] = 16.9 }),
            ("Event", new JsonObject { ["Type"] = "Pump", ["Start"] = "2026-09-20T17:10:00Z", ["BottleOz"] = 4.5 }),
            ("Event", new JsonObject { ["Type"] = "Medicine", ["Start"] = "2026-09-20T17:15:00Z", ["Text"] = "Prenatal vitamin" })
        };

        foreach (var (entitySet, body) in rows)
        {
            var guid = Guid.NewGuid();
            Assert.Equal(HttpStatusCode.OK, await SendBatchAsync(jane, "POST", entitySet, WithGuid(body, guid)));
            var saved = await jane.GetFromJsonAsync<JsonObject>($"/api/{entitySet}({guid})?$select=ModifiedAt", cancel);
            Assert.NotNull(saved!["ModifiedAt"]);
        }
    }

    async Task<HttpStatusCode> SendBatchAsync(HttpClient client, string method, string url, JsonObject body)
    {
        var batch = new JsonObject
        {
            ["requests"] = new JsonArray(new JsonObject
            {
                ["id"] = "1",
                ["method"] = method,
                ["url"] = url,
                ["headers"] = new JsonObject { ["content-type"] = "application/json" },
                ["body"] = body.DeepClone()
            })
        };
        var response = await client.PostAsJsonAsync("/api/$batch", batch, cancel);
        response.EnsureSuccessStatusCode();

        var result = await response.Content.ReadFromJsonAsync<JsonObject>(cancel);
        return (HttpStatusCode)result!["responses"]![0]!["status"]!.GetValue<int>();
    }

    async Task<List<JsonNode>> PullEventsAsync(HttpClient client, string cursor)
    {
        var url = $"/api/Event?$select={EventFields}&$filter=ModifiedAt ge {cursor}&$orderby=ModifiedAt";
        var result = await client.GetFromJsonAsync<JsonObject>(url, cancel);
        return result!["value"]!.AsArray().Select(e => e!).ToList();
    }

    static JsonObject WithGuid(JsonObject body, Guid guid)
    {
        var copy = body.DeepClone().AsObject();
        copy["Guid"] = guid.ToString();
        return copy;
    }
}
