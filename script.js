// Study Planner - Application State & Logic

// Helper to get formatted date string (YYYY-MM-DD) from a Date object
function getFormattedDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Global State
let state = {
  subjects: [],
  assignments: [],
  exams: [],
  subtasks: []
};

// Retrieve today's date string
const TODAY_STR = getFormattedDate(new Date());

// Subtask templates for each type
const SUBTASK_TEMPLATES = {
  assignment: {
    report: [
      "자료 조사 및 문헌 분석",
      "목차 구성 및 개요 작성",
      "초안 작성 및 본문 작성",
      "글 흐름 수정 및 맞춤법 검사",
      "최종 제출 및 확인"
    ],
    presentation: [
      "주제 선정 및 발표 개요 기획",
      "발표 자료 슬라이드 초안 제작",
      "발표 대본 및 스크립트 작성",
      "리허설 및 스피치 연습",
      "최종 발표 및 과제물 제출"
    ],
    problem: [
      "과제 문제 및 관련 기본 이론 파악",
      "1차 문제 풀이 및 답안 작성",
      "해설 참고 및 오답 분석",
      "유사/심화 문제 풀이",
      "최종 답안 정돈 및 제출"
    ],
    coding: [
      "요구사항 분석 및 알고리즘 설계",
      "핵심 기능 구현 및 코딩",
      "디버깅, 예외 처리 및 주석 작업",
      "테스트 케이스 검증 및 리팩토링",
      "최종 소스코드 압축 및 제출"
    ],
    other: [
      "과제 요구 조건 및 참고 자료 파악",
      "과제 수행 기획 및 일정 수립",
      "본 작업 및 핵심 콘텐츠 작성",
      "피드백 반영 및 레이아웃 수정",
      "마감일 전 최종 결과물 제출"
    ]
  },
  exam: {
    default: [
      "시험 범위 확인 및 공부 계획 수립",
      "강의자료/교재 핵심 개념 정리",
      "연습 문제 및 기출 시험지 풀이",
      "오답 정리 및 취약 단원 보완",
      "핵심 요약본 암기 및 최종 복습"
    ]
  }
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  initFormControls();
  bindEventHandlers();
  
  // Display today's date badge
  const dateBadge = document.getElementById('current-date-badge');
  if (dateBadge) {
    const d = new Date();
    dateBadge.textContent = `${d.getFullYear()}. ${String(d.getMonth() + 1).padStart(2, '0')}. ${String(d.getDate()).padStart(2, '0')}`;
  }

  // Initial Render
  renderAll();
});

// Load from LocalStorage
function loadData() {
  const loadedSubjects = localStorage.getItem('study_planner_subjects');
  const loadedAssignments = localStorage.getItem('study_planner_assignments');
  const loadedExams = localStorage.getItem('study_planner_exams');
  const loadedSubtasks = localStorage.getItem('study_planner_subtasks');

  state.subjects = loadedSubjects ? JSON.parse(loadedSubjects) : [];
  state.assignments = loadedAssignments ? JSON.parse(loadedAssignments) : [];
  state.exams = loadedExams ? JSON.parse(loadedExams) : [];
  state.subtasks = loadedSubtasks ? JSON.parse(loadedSubtasks) : [];
}

// Save to LocalStorage
function saveData() {
  localStorage.setItem('study_planner_subjects', JSON.stringify(state.subjects));
  localStorage.setItem('study_planner_assignments', JSON.stringify(state.assignments));
  localStorage.setItem('study_planner_exams', JSON.stringify(state.exams));
  localStorage.setItem('study_planner_subtasks', JSON.stringify(state.subtasks));
}

// Initialize Custom Form Interaction (Colors, Weekdays)
function initFormControls() {
  // Weekday selection logic (Course form)
  const dayBtns = document.querySelectorAll('.weekday-selector .day-btn');
  dayBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      btn.classList.toggle('active');
    });
  });

  // Color dot selection logic (Course form)
  const colorDots = document.querySelectorAll('.color-palette-selector .color-dot');
  colorDots.forEach(dot => {
    dot.addEventListener('click', () => {
      colorDots.forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
    });
  });
}

// Bind Event Handlers
function bindEventHandlers() {
  // Course Form Submit
  const courseForm = document.getElementById('course-form');
  courseForm.addEventListener('submit', handleAddCourse);

  // Assignment Form Submit
  const assignmentForm = document.getElementById('assignment-form');
  assignmentForm.addEventListener('submit', handleAddAssignment);

  // Exam Form Submit
  const examForm = document.getElementById('exam-form');
  examForm.addEventListener('submit', handleAddExam);

  // Timeline Filter Buttons
  const filterBtns = document.querySelectorAll('.schedule-filters .filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderTimeline(btn.dataset.filter);
    });
  });
}

// Get Days Difference
function getDaysDifference(dateStr1, dateStr2) {
  const d1 = new Date(dateStr1);
  const d2 = new Date(dateStr2);
  // Clear times to compare only dates
  d1.setHours(0,0,0,0);
  d2.setHours(0,0,0,0);
  const diffTime = d2 - d1;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Add Days to Date String
function addDays(dateStr, days) {
  const date = new Date(dateStr);
  date.setDate(date.getDate() + days);
  return getFormattedDate(date);
}

// Create Subtask Schedules
function generateSubtasks(createdDate, endDate, taskNames, parentId, parentType, parentTitle, subjectId) {
  const D = getDaysDifference(createdDate, endDate);
  const subtasks = [];
  
  for (let i = 0; i < taskNames.length; i++) {
    let scheduledDate;
    if (D <= 0) {
      // Due date is today or in the past: all scheduled for the target end date
      scheduledDate = endDate;
    } else {
      // Spread subtasks over D days
      const daysToAdd = Math.floor((i * D) / (taskNames.length - 1));
      scheduledDate = addDays(createdDate, daysToAdd);
    }
    
    subtasks.push({
      id: `${parentType}-${parentId}-${i}-${Date.now()}`,
      parentId: parentId,
      parentType: parentType,
      parentTitle: parentTitle,
      subjectId: subjectId,
      name: taskNames[i],
      scheduledDate: scheduledDate,
      completed: false
    });
  }
  
  return subtasks;
}

// Add Course Handler
function handleAddCourse(e) {
  e.preventDefault();

  const nameInput = document.getElementById('course-name');
  const profInput = document.getElementById('professor-name');
  const timeInput = document.getElementById('course-time');

  // Collect active days
  const activeDayBtns = document.querySelectorAll('.weekday-selector .day-btn.active');
  const days = Array.from(activeDayBtns).map(btn => btn.dataset.day);

  if (days.length === 0) {
    alert('최소 하루 이상의 수업 요일을 선택해 주세요.');
    return;
  }

  // Collect active color
  const activeColorDot = document.querySelector('.color-palette-selector .color-dot.active');
  const color = activeColorDot ? activeColorDot.dataset.color : 'blue';

  const newCourse = {
    id: `course-${Date.now()}`,
    name: nameInput.value.trim(),
    professor: profInput.value.trim(),
    time: timeInput.value || '시간 미지정',
    days: days,
    color: color
  };

  state.subjects.push(newCourse);
  saveData();
  renderAll();

  // Reset form
  e.target.reset();
  document.querySelectorAll('.weekday-selector .day-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.color-palette-selector .color-dot').forEach(dot => dot.classList.remove('active'));
  document.querySelector('.color-palette-selector .color-dot[data-color="blue"]').classList.add('active');
}

// Add Assignment Handler
function handleAddAssignment(e) {
  e.preventDefault();

  const courseSelect = document.getElementById('assign-course-select');
  const titleInput = document.getElementById('assignment-title');
  const dueDateInput = document.getElementById('assignment-due-date');
  const typeSelect = document.getElementById('assignment-type');

  if (!courseSelect.value) {
    alert('과목을 선택해 주세요. 등록된 과목이 없다면 먼저 과목을 추가해야 합니다.');
    return;
  }

  const assignmentId = `assign-${Date.now()}`;
  const title = titleInput.value.trim();
  const dueDate = dueDateInput.value;
  const type = typeSelect.value;
  const subjectId = courseSelect.value;

  const newAssignment = {
    id: assignmentId,
    subjectId: subjectId,
    title: title,
    dueDate: dueDate,
    type: type,
    createdDate: TODAY_STR
  };

  // Generate subtasks
  const taskNames = SUBTASK_TEMPLATES.assignment[type] || SUBTASK_TEMPLATES.assignment.other;
  const newTasks = generateSubtasks(TODAY_STR, dueDate, taskNames, assignmentId, 'assignment', title, subjectId);

  state.assignments.push(newAssignment);
  state.subtasks.push(...newTasks);
  
  saveData();
  renderAll();

  // Reset form
  e.target.reset();
}

// Add Exam Handler
function handleAddExam(e) {
  e.preventDefault();

  const courseSelect = document.getElementById('exam-course-select');
  const titleInput = document.getElementById('exam-title');
  const dateInput = document.getElementById('exam-date');
  const scopeInput = document.getElementById('exam-scope');

  if (!courseSelect.value) {
    alert('과목을 선택해 주세요. 등록된 과목이 없다면 먼저 과목을 추가해야 합니다.');
    return;
  }

  const examId = `exam-${Date.now()}`;
  const title = titleInput.value.trim();
  const examDate = dateInput.value;
  const scope = scopeInput.value.trim();
  const subjectId = courseSelect.value;

  const newExam = {
    id: examId,
    subjectId: subjectId,
    name: title,
    examDate: examDate,
    scope: scope,
    createdDate: TODAY_STR
  };

  // Generate subtasks
  const taskNames = SUBTASK_TEMPLATES.exam.default;
  const newTasks = generateSubtasks(TODAY_STR, examDate, taskNames, examId, 'exam', title, subjectId);

  state.exams.push(newExam);
  state.subtasks.push(...newTasks);

  saveData();
  renderAll();

  // Reset form
  e.target.reset();
}

// Toggle task check state
function toggleTaskCompletion(taskId) {
  const task = state.subtasks.find(t => t.id === taskId);
  if (task) {
    task.completed = !task.completed;
    saveData();
    renderAll();
  }
}

// Delete course (cascades delete to child assignments, exams, and subtasks)
function deleteCourse(courseId) {
  const course = state.subjects.find(c => c.id === courseId);
  if (!course) return;

  if (confirm(`과목 [${course.name}]을(를) 삭제하시겠습니까?\n이 과목에 속한 모든 과제, 시험 및 계획된 할 일들이 함께 삭제됩니다.`)) {
    // Filter out course
    state.subjects = state.subjects.filter(c => c.id !== courseId);
    
    // Find all assignments & exams linked to this course to delete their subtasks
    const linkedAssignIds = state.assignments.filter(a => a.subjectId === courseId).map(a => a.id);
    const linkedExamIds = state.exams.filter(e => e.subjectId === courseId).map(e => e.id);

    state.assignments = state.assignments.filter(a => a.subjectId !== courseId);
    state.exams = state.exams.filter(e => e.subjectId !== courseId);

    // Filter subtasks
    state.subtasks = state.subtasks.filter(t => 
      t.subjectId !== courseId && 
      !linkedAssignIds.includes(t.parentId) && 
      !linkedExamIds.includes(t.parentId)
    );

    saveData();
    renderAll();
  }
}

// Delete Parent Assignment or Exam (cascades to subtasks)
function deleteParentItem(parentId, parentType, parentTitle) {
  const displayType = parentType === 'assignment' ? '과제' : '시험';
  if (confirm(`등록된 ${displayType} [${parentTitle}] 일정을 삭제하시겠습니까?\n해당 일정의 세부 할 일도 모두 삭제됩니다.`)) {
    if (parentType === 'assignment') {
      state.assignments = state.assignments.filter(a => a.id !== parentId);
    } else {
      state.exams = state.exams.filter(e => e.id !== parentId);
    }
    
    // Remove linked subtasks
    state.subtasks = state.subtasks.filter(t => t.parentId !== parentId);

    saveData();
    renderAll();
  }
}

// RENDER FUNCTIONS

// Render Course Selector menus, Course List, Today's checklist, Timeline, and Progress bar
function renderAll() {
  renderCourseDropdowns();
  renderCourseGrid();
  renderTodayTodo();
  
  // Get active filter for timeline
  const activeTimelineFilterBtn = document.querySelector('.schedule-filters .filter-btn.active');
  const currentFilter = activeTimelineFilterBtn ? activeTimelineFilterBtn.dataset.filter : 'all';
  renderTimeline(currentFilter);
  
  renderProgress();
  
  // Trigger Lucide to render icon SVGs
  lucide.createIcons();
}

// Render Dropdowns for adding assignments and exams
function renderCourseDropdowns() {
  const assignSelect = document.getElementById('assign-course-select');
  const examSelect = document.getElementById('exam-course-select');
  
  const defaultOptionHtml = `<option value="" disabled selected>과목을 선택해주세요</option>`;
  
  if (state.subjects.length === 0) {
    const noSubjectHtml = `<option value="" disabled selected>과목을 먼저 등록해주세요</option>`;
    assignSelect.innerHTML = noSubjectHtml;
    examSelect.innerHTML = noSubjectHtml;
    return;
  }

  const optionsHtml = defaultOptionHtml + state.subjects.map(sub => 
    `<option value="${sub.id}">${sub.name} (${sub.professor} 교수)</option>`
  ).join('');

  assignSelect.innerHTML = optionsHtml;
  examSelect.innerHTML = optionsHtml;
}

// Render Registered Course List
function renderCourseGrid() {
  const grid = document.getElementById('courses-grid');
  const emptyState = document.getElementById('courses-empty-state');
  
  if (state.subjects.length === 0) {
    grid.style.display = 'none';
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';
  grid.style.display = 'grid';

  grid.innerHTML = state.subjects.map(sub => {
    const daysStr = sub.days.join(', ');
    return `
      <div class="course-card" style="border-left-color: var(--theme-${sub.color});">
        <div class="course-info">
          <h4>${escapeHTML(sub.name)}</h4>
          <div class="course-meta">
            <span><i data-lucide="user" style="width:12px;height:12px;"></i> ${escapeHTML(sub.professor)} 교수</span>
            <span><i data-lucide="clock" style="width:12px;height:12px;"></i> ${daysStr}요일 ${escapeHTML(sub.time)}</span>
          </div>
        </div>
        <div class="course-actions">
          <button class="course-delete-btn" onclick="deleteCourse('${sub.id}')" title="과목 삭제">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// Render Today's Tasks Checklist
function renderTodayTodo() {
  const list = document.getElementById('today-todo-list');
  const emptyState = document.getElementById('today-empty-state');
  const countBadge = document.getElementById('today-todo-count');

  // Filter tasks scheduled for today
  const todayTasks = state.subtasks.filter(t => t.scheduledDate === TODAY_STR);
  
  if (todayTasks.length === 0) {
    list.style.display = 'none';
    emptyState.style.display = 'flex';
    countBadge.textContent = '오늘 할 일 없음';
    return;
  }

  emptyState.style.display = 'none';
  list.style.display = 'flex';

  // Sort tasks: Incomplete first
  todayTasks.sort((a, b) => a.completed - b.completed);

  const incompleteCount = todayTasks.filter(t => !t.completed).length;
  countBadge.textContent = `${incompleteCount}개 남음`;

  list.innerHTML = todayTasks.map(task => {
    const subject = state.subjects.find(s => s.id === task.subjectId);
    const subjectName = subject ? subject.name : '기타';
    const subjectColor = subject ? subject.color : 'slate';
    const taskTypeLabel = task.parentType === 'assignment' ? '과제' : '시험';

    return `
      <li class="todo-item ${task.completed ? 'completed' : ''}">
        <div class="todo-item-left">
          <label class="custom-checkbox">
            <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTaskCompletion('${task.id}')">
            <span class="checkmark"></span>
          </label>
          <div class="todo-details">
            <span class="todo-text">${escapeHTML(task.name)}</span>
            <div class="todo-meta">
              <span class="subject-badge badge-${subjectColor}">${escapeHTML(subjectName)}</span>
              <span class="task-type-badge">${taskTypeLabel}: ${escapeHTML(task.parentTitle)}</span>
            </div>
          </div>
        </div>
        <button class="todo-delete-btn" onclick="deleteParentItem('${task.parentId}', '${task.parentType}', '${escapeQuote(task.parentTitle)}')" title="${taskTypeLabel} 일정 전체 삭제">
          <i data-lucide="trash-2"></i>
        </button>
      </li>
    `;
  }).join('');
}

// Render Timeline Schedule
function renderTimeline(filterType) {
  const timeline = document.getElementById('schedule-timeline');
  const emptyState = document.getElementById('schedule-empty-state');

  // Filter subtasks
  let filteredTasks = [...state.subtasks];
  if (filterType === 'assignment') {
    filteredTasks = filteredTasks.filter(t => t.parentType === 'assignment');
  } else if (filterType === 'exam') {
    filteredTasks = filteredTasks.filter(t => t.parentType === 'exam');
  }

  if (filteredTasks.length === 0) {
    timeline.style.display = 'none';
    emptyState.style.display = 'flex';
    return;
  }

  emptyState.style.display = 'none';
  timeline.style.display = 'flex';

  // Group subtasks by date
  const groups = {};
  filteredTasks.forEach(task => {
    if (!groups[task.scheduledDate]) {
      groups[task.scheduledDate] = [];
    }
    groups[task.scheduledDate].push(task);
  });

  // Sort dates ascending
  const sortedDates = Object.keys(groups).sort();

  timeline.innerHTML = sortedDates.map(dateStr => {
    const tasks = groups[dateStr];
    const isToday = dateStr === TODAY_STR;
    const displayDate = formatDateKorean(dateStr) + (isToday ? ' (오늘)' : '');

    const tasksHtml = tasks.map(task => {
      const subject = state.subjects.find(s => s.id === task.subjectId);
      const subjectName = subject ? subject.name : '기타';
      const subjectColor = subject ? subject.color : 'slate';
      const taskTypeLabel = task.parentType === 'assignment' ? '과제' : '시험';

      return `
        <div class="timeline-item-card ${task.completed ? 'completed' : ''}">
          <div class="todo-item-left">
            <label class="custom-checkbox">
              <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTaskCompletion('${task.id}')">
              <span class="checkmark"></span>
            </label>
            <div class="timeline-item-details">
              <div class="timeline-item-header">
                <span class="timeline-item-title">${escapeHTML(task.name)}</span>
              </div>
              <div class="todo-meta">
                <span class="subject-badge badge-${subjectColor}">${escapeHTML(subjectName)}</span>
                <span class="parent-ref-badge">${taskTypeLabel}: ${escapeHTML(task.parentTitle)}</span>
              </div>
            </div>
          </div>
          <button class="todo-delete-btn" onclick="deleteParentItem('${task.parentId}', '${task.parentType}', '${escapeQuote(task.parentTitle)}')" title="${taskTypeLabel} 일정 전체 삭제">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      `;
    }).join('');

    return `
      <div class="timeline-group ${isToday ? 'today' : ''}">
        <div class="timeline-date-marker">
          <div class="timeline-dot"></div>
          <span class="timeline-date-text">${displayDate}</span>
        </div>
        <div class="timeline-items">
          ${tasksHtml}
        </div>
      </div>
    `;
  }).join('');
}

// Render Global Progress Area
function renderProgress() {
  const percentText = document.getElementById('global-progress-percent');
  const progressBar = document.getElementById('global-progress-bar');
  const statusText = document.getElementById('global-progress-status');

  const totalTasks = state.subtasks.length;
  const completedTasks = state.subtasks.filter(t => t.completed).length;

  let percent = 0;
  if (totalTasks > 0) {
    percent = Math.round((completedTasks / totalTasks) * 100);
  }

  percentText.textContent = `${percent}%`;
  progressBar.style.width = `${percent}%`;

  // Status message based on completion percent
  let msg = '할 일을 추가하여 이번 학기를 채워나가세요!';
  if (totalTasks > 0) {
    if (percent === 0) {
      msg = '첫 걸음을 내딛어 볼까요? 오늘 할 일부터 시작해요!';
    } else if (percent < 30) {
      msg = `좋은 출발입니다! (${completedTasks}/${totalTasks} 완료)`;
    } else if (percent < 70) {
      msg = `꾸준히 잘하고 있어요! 조금만 더 달려봅시다! (${completedTasks}/${totalTasks} 완료)`;
    } else if (percent < 100) {
      msg = `완료가 머지않았습니다! 끝까지 화이팅! (${completedTasks}/${totalTasks} 완료)`;
    } else {
      msg = '대단해요! 🎉 이번 학기 등록된 모든 할 일을 달성했습니다! 완벽합니다!';
    }
  }

  statusText.textContent = msg;
}

// UTILITIES

// Format YYYY-MM-DD into "MM월 DD일 (요일)"
function formatDateKorean(dateStr) {
  const date = new Date(dateStr);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const weekDays = ['일', '월', '화', '수', '목', '금', '토'];
  const weekDay = weekDays[date.getDay()];
  return `${month}월 ${day}일 (${weekDay})`;
}

// Escape simple HTML injection
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// Escape single quotes for inline JS attributes
function escapeQuote(str) {
  if (!str) return '';
  return str.replace(/'/g, "\\'");
}
