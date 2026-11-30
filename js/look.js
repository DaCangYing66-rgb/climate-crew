/* =====================================================================
   风格开关（可撤销机制）
   - 组员认可的 v2.2 样子 = 「v22」；之后所有风格改动都写在 css/look-next.css 里，
     并且只在 <html data-look="next"> 时生效。
   - 地址后面加 #look-v22 → 回到组员认可的样子；加 #look-next → 用新风格。选择会记在浏览器里。
   - 页脚也有一个按钮可以切换。
   这个文件放在 <head> 里最先运行，避免页面先闪一下另一种样子。
   ===================================================================== */
(function () {
  var KEY = "cc-look", v = "next";
  try { v = localStorage.getItem(KEY) || "next"; } catch (e) {}
  if (location.hash === "#look-v22") v = "v22";
  if (location.hash === "#look-next") v = "next";
  try { localStorage.setItem(KEY, v); } catch (e) {}
  document.documentElement.setAttribute("data-look", v);
  window.setLook = function (n) {
    try { localStorage.setItem(KEY, n); } catch (e) {}
    location.href = location.href.split("#")[0] + "#look-" + n;
    location.reload();
  };
})();
