// Add interactive functionality

document.addEventListener('DOMContentLoaded', function() {
    // Like button functionality
    const likeButtons = document.querySelectorAll('.post-action-btn');
    likeButtons.forEach(button => {
        if (button.querySelector('.fa-heart')) {
            button.addEventListener('click', function() {
                const icon = this.querySelector('i');
                if (icon.classList.contains('far')) {
                    icon.classList.remove('far');
                    icon.classList.add('fas');
                    icon.style.color = '#e91e63';
                } else {
                    icon.classList.remove('fas');
                    icon.classList.add('far');
                    icon.style.color = '#666';
                }
            });
        }
    });

    // Add friend functionality
    const addFriendButtons = document.querySelectorAll('.add-friend-btn');
    addFriendButtons.forEach(button => {
        button.addEventListener('click', function() {
            if (this.textContent === 'Add') {
                this.textContent = 'Added';
                this.style.color = '#666';
            } else {
                this.textContent = 'Add';
                this.style.color = '#8b5cf6';
            }
        });
    });

    // Share memory button
    const shareMemoryBtn = document.querySelector('.share-memory-btn');
    if (shareMemoryBtn) {
        shareMemoryBtn.addEventListener('click', function() {
            const input = document.querySelector('.share-input');
            if (input.value.trim()) {
                alert('Memory shared!');
                input.value = '';
            }
        });
    }

    // Quick action buttons
    const quickActionButtons = document.querySelectorAll('.quick-action-btn');
    quickActionButtons.forEach(button => {
        button.addEventListener('click', function() {
            const action = this.textContent.trim();
            if (action === 'Share Memory') {
                document.querySelector('.share-input').focus();
            } else if (action === 'Liked Posts') {
                alert('Showing liked posts...');
            }
        });
    });
});

