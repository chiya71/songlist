
// Google 試算表網址
const sheetURL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQYHEQ1dTm5YIVbNVzl6IuVMGLdrEo_1zGx4Gmn9D3a2rW_3hPzSrWY4RpkIh8pdvypH8er0u5nUPsw/pub?output=csv";

// 儲存歌曲資料
let songs = [];
let currentLanguage = "全部";

// 取得網頁元件
const songList = document.getElementById("song-list");
const songCount = document.getElementById("song-count");
const searchInput = document.getElementById("search");
const filterButtons = document.querySelectorAll(".filters button");

// 讀取 Google 試算表
async function loadSongs() {
    try {
        const response = await fetch(sheetURL);

        if (!response.ok) {
            throw new Error("無法讀取試算表");
        }

        const csv = await response.text();

        const result = Papa.parse(csv, {
            header: false,
            skipEmptyLines: "greedy"
        });

        // 略過第一列標題
        songs = result.data.slice(1)
            .map(row => ({
                name: (row[0] || "").trim(),
                artist: (row[1] || "").trim(),
                language: (row[2] || "其他").trim()
            }))
            .filter(song => song.name !== "");

        renderSongs();

    } catch (error) {
        console.error(error);
        songCount.textContent = "歌單讀取失敗，請稍後再試。";
    }
}

// 顯示歌曲
function renderSongs() {
    const keyword = searchInput.value.trim().toLowerCase();

    const filteredSongs = songs.filter(song => {

        const matchLanguage =
            currentLanguage === "全部" ||
            song.language === currentLanguage;

        const matchKeyword =
            song.name.toLowerCase().includes(keyword) ||
            song.artist.toLowerCase().includes(keyword);

        return matchLanguage && matchKeyword;
    });

    songList.replaceChildren();

    // 找不到歌曲時
    if (filteredSongs.length === 0) {
        const row = songList.insertRow();
        const cell = row.insertCell();

        cell.colSpan = 2;
        cell.textContent = "找不到符合的歌曲";
        cell.style.textAlign = "center";
    }

    // 建立歌曲清單
    filteredSongs.forEach(song => {
        const row = songList.insertRow();

        row.insertCell().textContent = song.name;
        row.insertCell().textContent = song.artist;
    });

    // 更新歌曲數量
    songCount.textContent =
        `共 ${filteredSongs.length} 首歌曲`;
}

// 搜尋功能
searchInput.addEventListener("input", renderSongs);

// 語言分類功能
filterButtons.forEach(button => {
    button.addEventListener("click", () => {

        filterButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        currentLanguage = button.dataset.lang;

        renderSongs();
    });
});

// 網站開啟時自動讀取歌單
loadSongs();
