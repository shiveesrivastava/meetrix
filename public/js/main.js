const page = document.body.dataset.page;

function showMessage(elementId, message, type) {
  const messageEl = document.getElementById(elementId);
  messageEl.textContent = message;
  messageEl.className = `message ${type}`;
  messageEl.style.display = 'block';
}

function clearMessage(elementId) {
  const messageEl = document.getElementById(elementId);
  messageEl.style.display = 'none';
  messageEl.textContent = '';
}

if (page === 'login') {
  const loginTab = document.querySelector('[data-tab="login"]');
  const signupTab = document.querySelector('[data-tab="signup"]');
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');

  loginTab.addEventListener('click', () => {
    loginTab.classList.add('active');
    signupTab.classList.remove('active');
    loginForm.classList.add('active');
    signupForm.classList.remove('active');
    clearMessage('login-message');
    clearMessage('signup-message');
  });

  signupTab.addEventListener('click', () => {
    signupTab.classList.add('active');
    loginTab.classList.remove('active');
    signupForm.classList.add('active');
    loginForm.classList.remove('active');
    clearMessage('login-message');
    clearMessage('signup-message');
  });

  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearMessage('login-message');

    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (response.ok) {
        showMessage('login-message', 'Login successful! Redirecting...', 'success');
        setTimeout(() => {
          window.location.href = '/home';
        }, 1000);
      } else {
        showMessage('login-message', data.error || 'Login failed', 'error');
      }
    } catch (error) {
      showMessage('login-message', 'Network error. Please try again.', 'error');
    }
  });

  document.getElementById('signupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearMessage('signup-message');

    const username = document.getElementById('signup-username').value;
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('signup-confirm-password').value;

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, confirmPassword })
      });

      const data = await response.json();

      if (response.ok) {
        showMessage('signup-message', 'Registration successful! Please login.', 'success');
        document.getElementById('signupForm').reset();
        setTimeout(() => {
          loginTab.click();
        }, 1500);
      } else {
        showMessage('signup-message', data.error || 'Registration failed', 'error');
      }
    } catch (error) {
      showMessage('signup-message', 'Network error. Please try again.', 'error');
    }
  });
}

if (page === 'home') {
  async function loadUserInfo() {
    try {
      const response = await fetch('/api/users/me');
      if (response.ok) {
        const user = await response.json();
        document.getElementById('username-display').textContent = `Hello, ${user.username}!`;

        if (user.location && user.location.lat !== null && user.location.lng !== null) {
          showMessage(
            'location-status',
            `Current location: ${user.location.lat.toFixed(4)}, ${user.location.lng.toFixed(4)}`,
            'info'
          );
        }
      }
    } catch (error) {
      console.error('Error loading user info:', error);
    }
  }

  loadUserInfo();

  document.getElementById('get-location-btn').addEventListener('click', () => {
    clearMessage('location-status');

    if (!navigator.geolocation) {
      showMessage('location-status', 'Geolocation is not supported by your browser', 'error');
      return;
    }

    showMessage('location-status', 'Getting your location...', 'info');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        try {
          const response = await fetch('/api/users/location', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lat, lng })
          });

          const data = await response.json();

          if (response.ok) {
            showMessage(
              'location-status',
              `Location updated: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
              'success'
            );
          } else {
            showMessage('location-status', data.error || 'Failed to update location', 'error');
          }
        } catch (error) {
          showMessage('location-status', 'Network error. Please try again.', 'error');
        }
      },
      (error) => {
        let errorMessage = 'Unable to get your location. ';
        if (error.code === 1) {
          errorMessage += 'Permission denied. Please use manual entry below.';
        } else if (error.code === 2) {
          errorMessage += 'Location unavailable. Please use manual entry below.';
        } else {
          errorMessage += 'Please use manual entry below.';
        }
        showMessage('location-status', errorMessage, 'error');
      }
    );
  });

  document.getElementById('manual-location-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearMessage('location-status');

    const lat = parseFloat(document.getElementById('manual-lat').value);
    const lng = parseFloat(document.getElementById('manual-lng').value);

    try {
      const response = await fetch('/api/users/location', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lng })
      });

      const data = await response.json();

      if (response.ok) {
        showMessage(
          'location-status',
          `Location updated: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          'success'
        );
        document.getElementById('manual-location-form').reset();
      } else {
        showMessage('location-status', data.error || 'Failed to update location', 'error');
      }
    } catch (error) {
      showMessage('location-status', 'Network error. Please try again.', 'error');
    }
  });

  document.getElementById('logout-btn').addEventListener('click', handleLogout);
}

if (page === 'friends') {
  async function loadFriends() {
    clearMessage('friends-list-message');
    const friendsList = document.getElementById('friends-list');

    try {
      const response = await fetch('/api/friends');

      if (response.ok) {
        const friends = await response.json();

        if (friends.length === 0) {
          showMessage('friends-list-message', 'You have no friends yet. Add some!', 'info');
          friendsList.innerHTML = '';
        } else {
          friendsList.innerHTML = friends
            .map((friend) => {
              const locationText =
                friend.location && friend.location.lat !== null
                  ? `Location: ${friend.location.lat.toFixed(4)}, ${friend.location.lng.toFixed(4)}`
                  : 'No location set';

              return `
              <li>
                <div class="friend-info">
                  <div class="friend-name">${friend.username}</div>
                  <div class="friend-location">${locationText}</div>
                </div>
                <button class="btn btn-danger" onclick="removeFriend('${friend.username}')">Remove</button>
              </li>
            `;
            })
            .join('');
        }
      } else {
        showMessage('friends-list-message', 'Failed to load friends', 'error');
      }
    } catch (error) {
      showMessage('friends-list-message', 'Network error. Please try again.', 'error');
    }
  }

  window.removeFriend = async function (username) {
    try {
      const response = await fetch(`/api/friends/${username}`, {
        method: 'DELETE'
      });

      const data = await response.json();

      if (response.ok) {
        showMessage('friends-list-message', `${username} removed from friends`, 'success');
        loadFriends();
      } else {
        showMessage('friends-list-message', data.error || 'Failed to remove friend', 'error');
      }
    } catch (error) {
      showMessage('friends-list-message', 'Network error. Please try again.', 'error');
    }
  };

  loadFriends();

  document.getElementById('add-friend-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearMessage('add-friend-message');

    const friendUsername = document.getElementById('friend-username').value.trim();

    if (!friendUsername) {
      showMessage('add-friend-message', 'Please enter a username', 'error');
      return;
    }

    try {
      const response = await fetch('/api/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friendUsername })
      });

      const data = await response.json();

      if (response.ok) {
        showMessage('add-friend-message', `${friendUsername} added successfully!`, 'success');
        document.getElementById('friend-username').value = '';
        loadFriends();
      } else {
        showMessage('add-friend-message', data.error || 'Failed to add friend', 'error');
      }
    } catch (error) {
      showMessage('add-friend-message', 'Network error. Please try again.', 'error');
    }
  });

  document.getElementById('logout-btn').addEventListener('click', handleLogout);
}

if (page === 'trip') {
  let friendsList = [];

  async function loadFriendsForTrip() {
    clearMessage('friends-selection-message');
    const friendsCheckboxes = document.getElementById('friends-checkboxes');

    try {
      const response = await fetch('/api/friends');

      if (response.ok) {
        friendsList = await response.json();

        if (friendsList.length === 0) {
          showMessage(
            'friends-selection-message',
            'You need to add friends first to plan a trip!',
            'info'
          );
          friendsCheckboxes.innerHTML = '';
        } else {
          friendsCheckboxes.innerHTML = friendsList
            .map(
              (friend) => `
            <div class="checkbox-item">
              <input type="checkbox" id="friend-${friend.username}" value="${friend.username}">
              <label for="friend-${friend.username}">${friend.username}</label>
            </div>
          `
            )
            .join('');
        }
      } else {
        showMessage('friends-selection-message', 'Failed to load friends', 'error');
      }
    } catch (error) {
      showMessage('friends-selection-message', 'Network error. Please try again.', 'error');
    }
  }

  loadFriendsForTrip();

  document.getElementById('plan-trip-btn').addEventListener('click', async () => {
    clearMessage('friends-selection-message');
    const tripResults = document.getElementById('trip-results');
    tripResults.classList.remove('visible');

    const checkboxes = document.querySelectorAll(
      '#friends-checkboxes input[type="checkbox"]:checked'
    );
    const selectedFriends = Array.from(checkboxes).map((cb) => cb.value);

    if (selectedFriends.length === 0) {
      showMessage('friends-selection-message', 'Please select at least one friend', 'info');
      return;
    }

    try {
      const response = await fetch('/api/trip/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friendUsernames: selectedFriends })
      });

      const data = await response.json();

      if (response.ok) {
        displayTripResults(data);
      } else {
        if (data.missingLocation) {
          showMessage(
            'friends-selection-message',
            `Cannot plan trip: ${data.missingLocation.join(', ')} ${
              data.missingLocation.length > 1 ? 'have' : 'has'
            } not set their location`,
            'error'
          );
        } else {
          showMessage('friends-selection-message', data.error || 'Failed to plan trip', 'error');
        }
      }
    } catch (error) {
      showMessage('friends-selection-message', 'Network error. Please try again.', 'error');
    }
  });

  function displayTripResults(data) {
    const tripResults = document.getElementById('trip-results');
    const { meetingPoint, participants } = data;

    const html = `
      <div class="meeting-point">
        <h3>Meeting Point</h3>
        <div class="coordinates">
          Latitude: ${meetingPoint.lat.toFixed(6)}<br>
          Longitude: ${meetingPoint.lng.toFixed(6)}
        </div>
      </div>

      <h3>Participants and Distances</h3>
      <ul class="participants-list">
        ${participants
          .map(
            (p) => `
          <li class="participant-item">
            <div class="participant-name">${p.username}</div>
            <div class="participant-coords">Location: ${p.lat.toFixed(4)}, ${p.lng.toFixed(
              4
            )}</div>
            <div class="participant-distance">Distance from meeting point: ${
              p.distanceFromMeetingPointKm
            } km</div>
          </li>
        `
          )
          .join('')}
      </ul>
    `;

    tripResults.innerHTML = html;
    tripResults.classList.add('visible');

    // 🔹 Show the other two tiles
    const resultsCard = document.getElementById('results-card');
    const mapCard = document.getElementById('map-card');
    if (resultsCard) resultsCard.style.display = 'block';
    if (mapCard) mapCard.style.display = 'block';

    // 🔹 Switch layout to 3-column dashboard
    const tripGrid = document.getElementById('trip-grid');
    if (tripGrid) {
      tripGrid.classList.add('multi-column');
    }

    // 🔹 Update Google Maps iframe
    const mapSection = document.getElementById('map-section');
    const mapFrame = document.getElementById('map-frame');

    if (mapSection && mapFrame) {
      const lat = meetingPoint.lat;
      const lng = meetingPoint.lng;

      mapFrame.src = `https://www.google.com/maps?q=${lat},${lng}&z=14&output=embed`;
      mapSection.style.display = 'block';
    }
  }

  document.getElementById('logout-btn').addEventListener('click', handleLogout);
}

async function handleLogout() {
  try {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });

    // Optional: you can inspect response if needed
    // const data = await response.json();
    // console.log('Logout response:', data);

    // After logout, go back to login page
    window.location.href = '/';
  } catch (error) {
    console.error('Logout error:', error);
    // Even if the request fails, still try to send user to login
    window.location.href = '/';
  }
}

