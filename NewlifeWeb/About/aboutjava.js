// Pictures live in the Gallery folder: Main and Slide1 to Slide13.
// The file ending (.jpg, .png ...) is found automatically.
const folder = "../Gallery/";
const slideCount = 13;
const seconds = 7;
const endings = [".jpg", ".jpeg", ".png", ".webp", ".JPG", ".JPEG", ".PNG"];

// Try each file ending until the picture is found
function findPicture(name) {
  return new Promise(resolve => {
    let i = 0;
    const next = () => {
      if (i >= endings.length) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = next;
      img.src = folder + name + endings[i++];
    };
    next();
  });
}

// Scroll fade-in for the story
document.documentElement.classList.add("js");
const reveal = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      reveal.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 }) : null;
document.querySelectorAll(".chapter, .closing").forEach(el => reveal ? reveal.observe(el) : el.classList.add("visible"));

// Main picture beside the heading
const mainBox = document.getElementById("mainPic");
if (mainBox) {
  findPicture("Main").then(img => {
    if (!img) return;
    img.className = "main-img";
    img.alt = "NewLife Church Bayside";
    mainBox.appendChild(img);
  });
}

// Slideshow: shows the slides in a random order, changing every 7 seconds
const box = document.getElementById("gallery");
if (box) {
  const names = Array.from({ length: slideCount }, (_, i) => "Slide" + (i + 1));
  Promise.all(names.map(findPicture)).then(found => {
    const slides = found.filter(Boolean);
    if (!slides.length) return;
    slides.forEach(img => { img.alt = "Our church community"; box.appendChild(img); });

    let current = Math.floor(Math.random() * slides.length);
    slides[current].classList.add("show");
    if (slides.length < 2) return;

    setInterval(() => {
      let next;
      do { next = Math.floor(Math.random() * slides.length); } while (next === current);
      slides[current].classList.remove("show");
      slides[next].classList.add("show");
      current = next;
    }, seconds * 1000);
  });
}
