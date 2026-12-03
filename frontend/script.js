
function saveData(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function getData(key, fallback) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
}

async function sendToBackend(url, data) {
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Backend request failed");
    }

    return result;
}

function generatePlan() {
    const subjects = document.getElementById("subjects").value;
    const hours = Number(document.getElementById("hours").value);
    const result = document.getElementById("result");
    const submitButton = document.getElementById("submitPlan");

    const subjectList = subjects.split(",")
        .map(subject => subject.trim())
        .filter(subject => subject !== "");

    if (subjectList.length === 0 || !Number.isFinite(hours) || hours <= 0) {
        result.textContent = "Please enter valid subjects and study hours.";
        submitButton.style.display = "none";
        return;
    }

    const plan = {
        subjects: subjectList,
        hours: hours
    };

    saveData("studyPlan", plan);

    const timePerSubject = (hours / subjectList.length).toFixed(1);

    result.innerHTML = "<h3>Your Study Plan</h3>";

    subjectList.forEach((subject, index) => {
        const paragraph = document.createElement("p");
        paragraph.textContent = `${index + 1}. ${subject} - ${timePerSubject} hours`;
        result.appendChild(paragraph);
    });

    submitButton.style.display = "inline-block";
}

async function submitPlan() {
    const plan = getData("studyPlan", null);

    if (!plan) {
        alert("Please generate your study plan first.");
        return;
    }

    try {
        await sendToBackend("/api/plan", plan);
        location.href = "tasks.html";
    } catch (error) {
        alert("Plan save failed: " + error.message);
    }
}

function addTask() {
    const input = document.getElementById("taskInput");
    const task = input.value.trim();

    if (!task) {
        alert("Please enter a task.");
        return;
    }

    const tasks = getData("studyTasks", []);

    tasks.push({
        name: task,
        completed: false
    });

    saveData("studyTasks", tasks);
    input.value = "";
    displayTasks();
    updateDashboard();
}

function displayTasks() {
    const taskList = document.getElementById("taskList");

    if (!taskList) return;

    const tasks = getData("studyTasks", []);
    taskList.innerHTML = "";

    tasks.forEach((task, index) => {
        const li = document.createElement("li");
        const name = document.createElement("span");

        name.textContent = task.name;

        if (task.completed) {
            name.style.textDecoration = "line-through";
            name.style.color = "green";
        }

        const completeButton = document.createElement("button");
        completeButton.textContent = task.completed ? "Completed" : "Complete";
        completeButton.disabled = task.completed;

        completeButton.onclick = function () {
            tasks[index].completed = true;
            saveData("studyTasks", tasks);
            displayTasks();
            updateDashboard();
        };

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.onclick = function () {
            tasks.splice(index, 1);
            saveData("studyTasks", tasks);
            displayTasks();
            updateDashboard();
        };

        li.append(name, completeButton, deleteButton);
        taskList.appendChild(li);
    });

    const submitButton = document.getElementById("submitTasks");

    if (submitButton) {
        submitButton.style.display = tasks.length > 0 ? "inline-block" : "none";
    }
}

async function submitTasks() {
    const tasks = getData("studyTasks", []);

    if (tasks.length === 0) {
        alert("Please add at least one task.");
        return;
    }

    try {
        await sendToBackend("/api/tasks", { tasks: tasks });
        location.href = "progress.html";
    } catch (error) {
        alert("Tasks save failed: " + error.message);
    }
}

function calculateProgress() {
    const tasks = getData("studyTasks", []);
    const completed = tasks.filter(task => task.completed).length;
    const total = tasks.length;
    const percentage = total === 0 ? 0 : (completed / total) * 100;

    const result = document.getElementById("progressResult");

    if (result) {
        result.innerHTML = `
            <h3>Your Study Progress</h3>
            <p>Completed Tasks: ${completed}</p>
            <p>Total Tasks: ${total}</p>
            <p>Progress: ${percentage.toFixed(1)}%</p>
        `;
    }

    const submitButton = document.getElementById("submitProgress");

    if (submitButton) {
        submitButton.style.display = total > 0 ? "inline-block" : "none";
    }

    saveData("studyProgress", {
        completed: completed,
        total: total,
        percentage: percentage
    });
}

async function submitProgress() {
    const progress = getData("studyProgress", null);

    if (!progress || progress.total === 0) {
        alert("Please add study tasks first.");
        return;
    }

    try {
        await sendToBackend("/api/progress", progress);
        location.href = "suggestions.html";
    } catch (error) {
        alert("Progress save failed: " + error.message);
    }
}

function showSuggestions() {
    const plan = getData("studyPlan", null);
    const tasks = getData("studyTasks", []);
    const result = document.getElementById("suggestionResult");

    if (!result) return;

    if (!plan || tasks.length === 0) {
        result.textContent = "Please complete your study plan and tasks first.";
        return;
    }

    const completed = tasks.filter(task => task.completed).length;
    const percentage = (completed / tasks.length) * 100;

    let suggestion;

    if (percentage === 100) {
        suggestion = "Excellent work! All your study tasks are completed. Keep following your routine.";
    } else if (percentage >= 50) {
        suggestion = "Good progress! Complete your remaining tasks and revise your subjects regularly.";
    } else {
        suggestion = "Start with one important task at a time. Follow your timetable and take short breaks.";
    }

    result.innerHTML = `
        <h3>Your AI Study Suggestions</h3>
        <p>${suggestion}</p>
        <p>Subjects: ${plan.subjects.join(", ")}</p>
        <p>Study Hours: ${plan.hours}</p>
    `;
}

function finishStudy() {
    const plan = getData("studyPlan", null);
    const progress = getData("studyProgress", null);

    if (!plan || !progress) {
        alert("Please complete all previous steps first.");
        return;
    }

    const summary = document.getElementById("finalSummary");
    const content = document.getElementById("summaryContent");

    content.innerHTML = `
        <p>Subjects: ${plan.subjects.join(", ")}</p>
        <p>Available Study Hours: ${plan.hours}</p>
        <p>Completed Tasks: ${progress.completed}</p>
        <p>Total Tasks: ${progress.total}</p>
        <p>Overall Progress: ${progress.percentage.toFixed(1)}%</p>
    `;

    summary.style.display = "block";
    summary.scrollIntoView({ behavior: "smooth" });
}

function updateDashboard() {
    const tasks = getData("studyTasks", []);
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;
    const percentage = total === 0 ? 0 : (completed / total) * 100;

    const totalElement = document.getElementById("totalTasks");
    const completedElement = document.getElementById("completedTasks");
    const pendingElement = document.getElementById("pendingTasks");
    const progressElement = document.getElementById("dashboardProgress");

    if (totalElement) totalElement.textContent = total;
    if (completedElement) completedElement.textContent = completed;
    if (pendingElement) pendingElement.textContent = pending;
    if (progressElement) progressElement.textContent = percentage.toFixed(1) + "%";
}

document.addEventListener("DOMContentLoaded", function () {
    displayTasks();
    calculateProgress();
    showSuggestions();
    updateDashboard();
});
