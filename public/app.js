document.addEventListener('DOMContentLoaded', () => {
  // Navigation Logic
  const navBtns = document.querySelectorAll('.nav-btn');
  const sections = document.querySelectorAll('.dashboard-section');

  function goToSection(targetId) {
    navBtns.forEach(b => b.classList.remove('active'));
    sections.forEach(s => s.classList.remove('active'));
    
    const activeBtn = Array.from(navBtns).find(btn => btn.getAttribute('data-target') === targetId);
    if(activeBtn) activeBtn.classList.add('active');
    
    document.getElementById(targetId).classList.add('active');
  }

  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      goToSection(btn.getAttribute('data-target'));
    });
  });

  // Jump Links
  document.getElementById('jump-to-analyzer').addEventListener('click', () => goToSection('section-analyzer'));
  document.getElementById('jump-to-settings').addEventListener('click', () => goToSection('section-settings'));

  // -----------------------------------------------------
  // Profile Settings (localStorage)
  // -----------------------------------------------------
  const profileForm = document.getElementById('profile-form');
  const saveMsg = document.getElementById('save-success-msg');
  const profileWarning = document.getElementById('profile-warning');

  // Input fields
  const profAge = document.getElementById('prof-age');
  const profWeight = document.getElementById('prof-weight');
  const profGoal = document.getElementById('prof-goal');
  const profDiet = document.getElementById('prof-diet');
  const profActivity = document.getElementById('prof-activity');
  const profAllergies = document.getElementById('prof-allergies');
  const profMedications = document.getElementById('prof-medications');

  // Load profile on start
  function loadProfile() {
    const profile = JSON.parse(localStorage.getItem('nutri_profile'));
    if (profile) {
      profAge.value = profile.age || '';
      profWeight.value = profile.weight || '';
      profGoal.value = profile.goal || 'healthy lifestyle';
      profDiet.value = profile.diet || 'none';
      profActivity.value = profile.activity || 'sedentary';
      profAllergies.value = profile.allergies || '';
      profMedications.value = profile.medications || '';
      profileWarning.style.display = 'none';
    } else {
      profileWarning.style.display = 'block';
    }
  }

  // Save profile
  profileForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const profileData = {
      age: profAge.value,
      weight: profWeight.value,
      goal: profGoal.value,
      diet: profDiet.value,
      activity: profActivity.value,
      allergies: profAllergies.value,
      medications: profMedications.value
    };
    
    localStorage.setItem('nutri_profile', JSON.stringify(profileData));
    
    // Show success msg
    saveMsg.style.display = 'block';
    profileWarning.style.display = 'none';
    
    setTimeout(() => {
      saveMsg.style.display = 'none';
    }, 3000);
  });

  // Initialize
  loadProfile();

  // -----------------------------------------------------
  // AI Analyzer Logic
  // -----------------------------------------------------
  const form = document.getElementById('nutrition-form');
  const inputSection = document.querySelector('.input-section');
  const loadingSection = document.getElementById('loading-section');
  const resultsSection = document.getElementById('results-section');
  const resetBtn = document.getElementById('reset-btn');
  
  const resAnalysis = document.getElementById('res-analysis');
  const resUnhealthy = document.getElementById('res-unhealthy');
  const resAlternatives = document.getElementById('res-alternatives');
  const resNextMeal = document.getElementById('res-next-meal');
  const resHabit = document.getElementById('res-habit');
  
  const healthScoreValue = document.getElementById('health-score-value');
  const healthScoreCircle = document.getElementById('health-score-circle');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const foodInput = document.getElementById('food-input').value.trim();
    if (!foodInput) return;

    // Get current profile
    const profile = JSON.parse(localStorage.getItem('nutri_profile')) || {};

    // UI transitions
    inputSection.classList.add('hidden');
    resultsSection.classList.add('hidden');
    loadingSection.classList.remove('hidden');
    profileWarning.style.display = 'none';

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          input: foodInput, 
          goal: profile.goal || 'healthy lifestyle',
          age: profile.age || '',
          weight: profile.weight || '',
          diet: profile.diet || 'none',
          activity: profile.activity || 'sedentary',
          allergies: profile.allergies || 'none',
          medications: profile.medications || 'none'
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch analysis');
      }

      // Populate results with markdown parsing
      resAnalysis.innerHTML = marked.parse(data.health_analysis || 'Analysis not available.');
      resUnhealthy.innerHTML = marked.parse(data.what_is_unhealthy || 'N/A');
      resAlternatives.innerHTML = marked.parse(data.better_alternatives || 'N/A');
      resNextMeal.innerHTML = marked.parse(data.next_meal_suggestion || 'N/A');
      resHabit.innerHTML = marked.parse(data.habit_improvement_tip || 'N/A');
      
      // Handle Health Score
      const score = data.health_score || 0;
      healthScoreValue.textContent = score;
      
      // Update color class based on score
      healthScoreCircle.classList.remove('score-good', 'score-average', 'score-poor');
      if (score >= 8) {
        healthScoreCircle.classList.add('score-good');
      } else if (score >= 5) {
        healthScoreCircle.classList.add('score-average');
      } else {
        healthScoreCircle.classList.add('score-poor');
      }

      // Show results
      loadingSection.classList.add('hidden');
      resultsSection.classList.remove('hidden');

    } catch (error) {
      console.error(error);
      alert('Error: ' + error.message);
      
      // Revert UI on error
      loadingSection.classList.add('hidden');
      inputSection.classList.remove('hidden');
    }
  });

  resetBtn.addEventListener('click', () => {
    document.getElementById('food-input').value = '';
    resultsSection.classList.add('hidden');
    inputSection.classList.remove('hidden');
    // Check if warning should be shown again
    if(!localStorage.getItem('nutri_profile')) {
      profileWarning.style.display = 'block';
    }
  });
});
