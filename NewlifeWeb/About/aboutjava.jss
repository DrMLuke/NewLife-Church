// Church community gallery: fades through the photos in the gallery folder.
// Add your photo file names here (the gallery folder sits next to the About and Home folders).
const photos = ["gallery1.jpg", "gallery2.jpg", "gallery3.jpg", "gallery4.jpg"];
const folder = "../Gallery/";
const seconds = 4;

const box = document.getElementById("gallery");
if (box) {
  const loaded = [];
  let current = 0;

  const start = () => {
    if (loaded.length < 2) return;
    setInterval(() => {
      loaded[current].classList.remove("show");
      current = (current + 1) % loaded.length;
      loaded[current].classList.add("show");
    }, seconds * 1000);
  };

  let checked = 0;
  photos.forEach(name => {
    const img = new Image();
    img.alt = "Our church community";
    img.onload = () => {
      loaded.push(img);
      box.appendChild(img);
      if (loaded.length === 1) img.classList.add("show");
    };
    img.onerror = () => {};
    img.onloadend = null;
    img.src = folder + name;
  });
  setTimeout(start, 1500);
}
