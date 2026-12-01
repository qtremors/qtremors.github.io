/** Shows the original portfolio toast (the #toast element rendered by the site layout). */
let timer: number | undefined;

export function showToast(message: string, duration = 3000): void {
    const toast = document.getElementById("toast");
    if (!toast) return;
    window.clearTimeout(timer);
    toast.textContent = message;
    toast.classList.add("show");
    timer = window.setTimeout(() => toast.classList.remove("show"), duration);
}
