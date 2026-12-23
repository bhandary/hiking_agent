"""park_record keeps the first https image and drops everything else."""

from hike_agent.services.nps import park_record


def test_park_record_keeps_the_first_https_image():
    record = park_record(
        {
            "fullName": "Rocky Mountain National Park",
            "images": [
                {"url": "http://www.nps.gov/insecure.jpg", "altText": "skip"},
                {
                    "url": "https://www.nps.gov/romo/photo.jpg",
                    "altText": "Longs Peak above Bear Lake",
                    "caption": "caption",
                    "title": "title",
                },
            ],
        }
    )
    assert record["image_url"] == "https://www.nps.gov/romo/photo.jpg"
    assert record["image_alt"] == "Longs Peak above Bear Lake"


def test_park_record_uses_caption_then_title_for_alt_text():
    captioned = park_record(
        {
            "name": "Park",
            "images": [{"url": "https://www.nps.gov/caption.jpg", "caption": "A lake", "title": "Lake"}],
        }
    )
    titled = park_record(
        {"name": "Park", "images": [{"url": "https://www.nps.gov/title.jpg", "title": "Summit"}]}
    )
    assert captioned["image_alt"] == "A lake"
    assert titled["image_alt"] == "Summit"


def test_park_record_missing_images_leaves_photo_fields_empty():
    record = park_record({"fullName": "Rocky Mountain National Park"})
    assert record["image_url"] == ""
    assert record["image_alt"] == ""


def test_park_record_drops_non_https_images():
    record = park_record(
        {
            "fullName": "Rocky Mountain National Park",
            "images": [
                {"url": "http://www.nps.gov/photo.jpg", "altText": "http"},
                {"url": "/relative/photo.jpg", "altText": "relative"},
                {"url": "ftp://files.example/photo.jpg", "altText": "ftp"},
            ],
        }
    )
    assert record["image_url"] == ""
    assert record["image_alt"] == ""


def test_park_record_carries_duration_when_present():
    record = park_record({"name": "Bear Lake Trail", "duration": "2 hours"})
    assert record["duration"] == "2 hours"
    missing = park_record({"name": "Bear Lake Trail"})
    assert "duration" not in missing
