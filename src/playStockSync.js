export default function playStockSync(event) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const video = document.getElementById("stocksync-video");
  if (!video) return;

  video.muted = false;
  video.play().catch(() => {
    // The player still offers manual playback if autoplay is restricted.
  });
}
