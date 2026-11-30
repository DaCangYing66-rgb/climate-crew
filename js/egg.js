/* =====================================================================
   彩蛋（W0b）：双击 Logo（首屏大 Logo 或导航栏的「Climate Crew」）打开 City Builders
   - 这一块平时是 hidden（display: none），页面上看不到，也不占位置
   - dblclick = 浏览器原生的「双击」事件；单击仍然是正常的「回到顶部」
   - 打开后：显示这一节 → 让里面的 3D 城市按新尺寸重画 → 用转场跳过去
   ===================================================================== */
(function () {
  const egg = document.getElementById("city-builders");
  function open() {
    egg.classList.remove("hidden");
    if (window.GameB && GameB.city && GameB.city()) GameB.city().resize();
    window.warpTo ? warpTo("#city-builders") : egg.scrollIntoView();
  }
  function close() {
    window.warpTo ? warpTo("#top") : scrollTo(0, 0);
    setTimeout(() => egg.classList.add("hidden"), 600);
  }
  document.querySelectorAll(".egg-trigger").forEach(el => el.addEventListener("dblclick", e => { e.preventDefault(); open(); }));
  egg.querySelector(".egg-close").addEventListener("click", close);
  if (location.hash === "#city-builders") open();
})();
