const $ = id => document.getElementById(id);
const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

let tasks = JSON.parse(localStorage.getItem("taskly")) || [];
let filter = "all";
let dragged = null;
let deleted = null;
let timer;

const isLate = t => !t.done && t.date && t.date < today;

function update() {
    localStorage.setItem("taskly", JSON.stringify(tasks));
    render();
}

function makeButton(text, action) {
    const btn = document.createElement("button");
    btn.textContent = text;
    btn.onclick = action;
    return btn;
}

function editTask(task) {
    const text = prompt("Edit task", task.text);
    if (text && text.trim()) {
        task.text = text.trim();
        update();
    }
}

function deleteTask(task) {
    deleted = { task: task, index: tasks.indexOf(task) };
    tasks.splice(deleted.index, 1);
    $("toast").hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => $("toast").hidden = true, 4000);
    update();
}

function createItem(task) {
    const li = document.createElement("li");
    li.className = task.priority;
    li.classList.toggle("done", task.done);
    li.classList.toggle("late", Boolean(isLate(task)));

    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = task.done;
    check.onchange = () => { task.done = check.checked; update(); };

    const span = document.createElement("span");
    span.textContent = task.text; // safe from XSS
    span.ondblclick = () => editTask(task);

    const due = document.createElement("small");
    due.textContent = task.date ? " " + task.date : "";

    li.append(check, span, due,
        makeButton("Edit", () => editTask(task)),
        makeButton("Delete", () => deleteTask(task)));

    // drag and drop
    li.draggable = true;
    li.ondragstart = () => dragged = task;
    li.ondragover = e => e.preventDefault();
    li.ondrop = e => {
        e.preventDefault();
        if (!dragged) return;
        const to = tasks.indexOf(task);
        tasks.splice(tasks.indexOf(dragged), 1);
        tasks.splice(to, 0, dragged);
        dragged = null;
        update();
    };
    return li;
}

function render() {
    const query = $("search").value.toLowerCase();
    const rules = {
        all: () => true,
        today: t => t.date === today,
        pending: t => !t.done,
        done: t => t.done
    };

    $("list").innerHTML = "";
    tasks
        .filter(rules[filter])
        .filter(t => t.text.toLowerCase().includes(query))
        .forEach(t => $("list").append(createItem(t)));

    const done = tasks.filter(t => t.done).length;
    $("total").textContent = tasks.length;
    $("done").textContent = done;
    $("pending").textContent = tasks.length - done;
    $("overdue").textContent = tasks.filter(isLate).length;
    $("bar").max = tasks.length || 1;
    $("bar").value = done;
}

$("form").onsubmit = e => {
    e.preventDefault();
    const text = $("input").value.trim();
    if (!text) return;
    tasks.push({ text: text, date: $("date").value, priority: $("priority").value, done: false });
    $("form").reset();
    update();
};

$("undo").onclick = () => {
    if (!deleted) return;
    tasks.splice(deleted.index, 0, deleted.task);
    deleted = null;
    $("toast").hidden = true;
    update();
};

document.querySelectorAll(".filter").forEach(btn => {
    btn.onclick = () => {
        filter = btn.dataset.filter;
        document.querySelector(".filter.active").classList.remove("active");
        btn.classList.add("active");
        render();
    };
});

$("search").oninput = render;
$("clear").onclick = () => { tasks = tasks.filter(t => !t.done); update(); };

$("export").onclick = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify(tasks, null, 2)]));
    link.download = "tasks.json";
    link.click();
};

document.addEventListener("keydown", e => {
    if (e.key === "/" && !["INPUT", "SELECT"].includes(document.activeElement.tagName)) {
        e.preventDefault();
        $("search").focus();
    }
});

render();