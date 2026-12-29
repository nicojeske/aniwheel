# 🎡 AniWheel

AniWheel is a fun and interactive tool that helps you and your friends decide what anime to watch next from your AniList watchlists. No more endless scrolling and indecision - let the wheel decide for you!

![](.github/screen.png)

## ✨ Features

- 🎲 Randomly select an anime from your AniList Planning/Watching list
- 👥 Add multiple AniList users to find common shows h

## 🚀 Getting Started

1. Visit [AniWheel](https://aniwheel.com)
2. Enter your AniList username
3. Optionally add friends' usernames to find common shows
4. Spin the wheel and discover your next anime!

## 👯 Shared rooms

In a room everyone adds their own list on their own device, sees the shows the group has in common, and watches the same wheel stop on the same show.

Rooms need a second small service, the room server in [`room-server/`](room-server). It keeps rooms in memory only, so run **one** instance; a restart ends all open rooms. Until it is running, leave rooms off (the default).

1. Run `ghcr.io/nicojeske/aniwheel-rooms:latest` (port 3001, health check at `/healthz`).
2. Send WebSocket requests for `/ws` on the website's host to it. If it has its own host instead, set `NEXT_PUBLIC_ROOMS_URL`, for example `wss://rooms.example.com`.
3. Start the website with `NEXT_PUBLIC_ENABLE_ROOMS=true`.

If you change `NEXT_PUBLIC_WHEEL_LIMIT`, set the room server's `WHEEL_LIMIT` to the same number. When a room ends, the server logs one line with the number of people, spins and minutes, and no names.

### Development

```sh
npm install && (cd room-server && npm install)
(cd room-server && npm run dev)   # needs Node 22.18 or newer
npm run dev                       # http://localhost:3000, with rooms on
(cd room-server && npm test)
```

## 🤝 Contributing

Contributions are welcome! Feel free to submit issues and pull requests.

## 📝 License

This project is licensed under the AGPL-3.0 license - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [AniList](https://anilist.co) for providing the API
- [AnimeThemes.moe](https://animethemes.moe) for providing the opening themes
- All the contributors and users of AniWheel

---

Made with ❤️ for anime fans everywhere