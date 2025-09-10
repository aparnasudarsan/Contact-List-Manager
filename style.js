/**
 * Contact Manager Application
 * A modern contact management system with DOM manipulation
 * Features: Add, Edit, Delete, Search contacts with animations
 */

class ContactManager {
    constructor() {
        this.contacts = this.loadContacts();
        this.currentEditId = null;
        this.initializeEventListeners();
        this.renderContacts();
        this.updateContactCount();
    }

    /**
     * Load contacts from storage
     * @returns {Array} Array of contact objects
     */
    loadContacts() {
        // Using in-memory storage for demo purposes
        // In production, this would load from localStorage or API
        return [];
    }

    /**
     * Save contacts to storage
     */
    saveContacts() {
        // In a real application, this would save to localStorage or server
        // localStorage.setItem('contacts', JSON.stringify(this.contacts));
        // For this demo, we keep everything in memory
    }

    /**
     * Initialize all event listeners for the application
     */
    initializeEventListeners() {
        // Add contact form submission
        const contactForm = document.getElementById('contactForm');
        contactForm.addEventListener('submit', (e) => this.handleAddContact(e));

        // Edit contact save button
        const saveEditBtn = document.getElementById('saveEditBtn');
        saveEditBtn.addEventListener('click', () => this.handleEditContact());

        // Real-time search functionality
        const searchInput = document.getElementById('searchInput');
        searchInput.addEventListener('input', (e) => this.handleSearch(e));

        // Handle Enter key in edit modal
        const editForm = document.getElementById('editContactForm');
        editForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleEditContact();
        });

        // Add keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
    }

    /**
     * Handle keyboard shortcuts for better UX
     * @param {KeyboardEvent} e - Keyboard event
     */
    handleKeyboardShortcuts(e) {
        // Ctrl/Cmd + / to focus search
        if ((e.ctrlKey || e.metaKey) && e.key === '/') {
            e.preventDefault();
            document.getElementById('searchInput').focus();
        }
        
        // Escape to clear search
        if (e.key === 'Escape' && document.activeElement === document.getElementById('searchInput')) {
            document.getElementById('searchInput').value = '';
            this.renderContacts();
        }
    }

    /**
     * Handle adding a new contact
     * @param {Event} e - Form submit event
     */
    handleAddContact(e) {
        e.preventDefault();
        
        const nameInput = document.getElementById('contactName');
        const phoneInput = document.getElementById('contactPhone');
        
        const name = nameInput.value.trim();
        const phone = phoneInput.value.trim();

        // Validation
        if (!this.validateInputs(name, phone)) {
            return;
        }

        // Check for duplicate phone numbers
        if (this.isDuplicatePhone(phone)) {
            this.showToast('Contact with this phone number already exists', 'warning');
            return;
        }

        // Create new contact
        const newContact = {
            id: this.generateId(),
            name: name,
            phone: phone,
            createdAt: new Date().toISOString()
        };

        // Add contact with animation
        this.addContactWithAnimation(newContact);
        
        // Clear form and provide feedback
        this.clearAddForm();
        this.showToast(`Contact "${name}" added successfully!`, 'success');
        
        // Focus back to name input for quick successive additions
        setTimeout(() => nameInput.focus(), 100);
    }

    /**
     * Handle editing an existing contact
     */
    handleEditContact() {
        const name = document.getElementById('editName').value.trim();
        const phone = document.getElementById('editPhone').value.trim();

        // Validation
        if (!this.validateInputs(name, phone)) {
            return;
        }

        // Check for phone duplicates (excluding current contact)
        if (this.isDuplicatePhone(phone, this.currentEditId)) {
            this.showToast('Another contact with this phone number already exists', 'warning');
            return;
        }

        // Update contact
        const contactIndex = this.contacts.findIndex(c => c.id === this.currentEditId);
        if (contactIndex !== -1) {
            const oldName = this.contacts[contactIndex].name;
            this.contacts[contactIndex] = {
                ...this.contacts[contactIndex],
                name: name,
                phone: phone,
                updatedAt: new Date().toISOString()
            };
            
            this.saveContacts();
            this.renderContacts();
            this.updateContactCount();
            
            // Hide modal and show success
            this.hideEditModal();
            this.showToast(`Contact "${oldName}" updated successfully!`, 'success');
        }
    }

    /**
     * Handle search functionality
     * @param {Event} e - Input event
     */
    handleSearch(e) {
        const query = e.target.value.toLowerCase().trim();
        this.renderContacts(query);
        
        // Show search stats
        if (query) {
            const filteredCount = this.getFilteredContacts(query).length;
            this.updateSearchStats(filteredCount, query);
        }
    }

    /**
     * Open edit modal for a specific contact
     * @param {number} id - Contact ID
     */
    editContact(id) {
        const contact = this.contacts.find(c => c.id === id);
        if (!contact) return;

        this.currentEditId = id;
        document.getElementById('editName').value = contact.name;
        document.getElementById('editPhone').value = contact.phone;
        
        const modal = new bootstrap.Modal(document.getElementById('editModal'));
        modal.show();
        
        // Focus on name field when modal is fully shown
        document.getElementById('editModal').addEventListener('shown.bs.modal', () => {
            document.getElementById('editName').focus();
            document.getElementById('editName').select();
        }, { once: true });
    }

    /**
     * Delete a contact with confirmation
     * @param {number} id - Contact ID
     */
    deleteContact(id) {
        const contact = this.contacts.find(c => c.id === id);
        if (!contact) return;

        // Show custom confirmation dialog
        if (this.showDeleteConfirmation(contact.name)) {
            this.deleteContactWithAnimation(id, contact.name);
        }
    }

    /**
     * Show custom delete confirmation
     * @param {string} name - Contact name
     * @returns {boolean} User confirmation
     */
    showDeleteConfirmation(name) {
        return confirm(`🗑️ Delete Contact\n\nAre you sure you want to delete "${name}"?\n\nThis action cannot be undone.`);
    }

    /**
     * Delete contact with fade-out animation
     * @param {number} id - Contact ID
     * @param {string} name - Contact name
     */
    deleteContactWithAnimation(id, name) {
        const contactElement = document.querySelector(`[data-id="${id}"]`);
        if (!contactElement) return;

        // Add fade-out animation
        contactElement.classList.add('fade-out');
        
        setTimeout(() => {
            this.contacts = this.contacts.filter(c => c.id !== id);
            this.saveContacts();
            this.renderContacts();
            this.updateContactCount();
            this.showToast(`Contact "${name}" deleted successfully!`, 'success');
        }, 300);
    }

    /**
     * Render contacts list with optional search filter
     * @param {string} searchQuery - Search query to filter contacts
     */
    renderContacts(searchQuery = '') {
        const contactsList = document.getElementById('contactsList');
        let filteredContacts = this.getFilteredContacts(searchQuery);

        if (filteredContacts.length === 0) {
            this.renderEmptyState(contactsList, searchQuery);
        } else {
            this.renderContactList(contactsList, filteredContacts);
        }
    }

    /**
     * Get filtered contacts based on search query
     * @param {string} searchQuery - Search query
     * @returns {Array} Filtered contacts
     */
    getFilteredContacts(searchQuery) {
        if (!searchQuery) return this.contacts;
        
        return this.contacts.filter(contact => 
            contact.name.toLowerCase().includes(searchQuery) ||
            contact.phone.includes(searchQuery)
        );
    }

    /**
     * Render empty state
     * @param {Element} container - Container element
     * @param {string} searchQuery - Current search query
     */
    renderEmptyState(container, searchQuery) {
        if (searchQuery) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search fa-3x mb-3 text-muted"></i>
                    <h5>No contacts found</h5>
                    <p>No contacts match "${this.escapeHtml(searchQuery)}"</p>
                    <small class="text-muted">Try a different search term</small>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-address-book fa-3x mb-3 text-muted"></i>
                    <h5>No contacts yet</h5>
                    <p>Add your first contact using the form above!</p>
                    <small class="text-muted">💡 Tip: Use Ctrl+/ to quickly search</small>
                </div>
            `;
        }
    }

    /**
     * Render the contact list
     * @param {Element} container - Container element
     * @param {Array} contacts - Contacts to render
     */
    renderContactList(container, contacts) {
        // Sort contacts alphabetically by name
        contacts.sort((a, b) => a.name.localeCompare(b.name));
        
        container.innerHTML = contacts.map(contact => this.createContactHTML(contact)).join('');
    }

    /**
     * Create HTML for a single contact
     * @param {Object} contact - Contact object
     * @returns {string} HTML string
     */
    createContactHTML(contact) {
        const initials = this.getInitials(contact.name);
        const timeAgo = contact.createdAt ? this.getTimeAgo(contact.createdAt) : '';
        
        return `
            <div class="contact-item" data-id="${contact.id}">
                <div class="d-flex justify-content-between align-items-center">
                    <div class="d-flex align-items-center">
                        <div class="contact-avatar me-3">
                            ${initials}
                        </div>
                        <div>
                            <h6 class="mb-1">
                                <i class="fas fa-user text-primary me-2"></i>
                                ${this.escapeHtml(contact.name)}
                            </h6>
                            <p class="mb-0 text-muted small">
                                <i class="fas fa-phone me-2"></i>
                                ${this.escapeHtml(contact.phone)}
                            </p>
                            ${timeAgo ? `<small class="text-muted">Added ${timeAgo}</small>` : ''}
                        </div>
                    </div>
                    <div class="btn-group">
                        <button class="btn btn-outline-warning btn-sm" 
                                onclick="contactManager.editContact(${contact.id})" 
                                title="Edit contact">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-outline-danger btn-sm" 
                                onclick="contactManager.deleteContact(${contact.id})" 
                                title="Delete contact">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Get initials from a name
     * @param {string} name - Full name
     * @returns {string} Initials
     */
    getInitials(name) {
        return name
            .split(' ')
            .map(word => word[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    }

    /**
     * Get time ago string
     * @param {string} dateString - ISO date string
     * @returns {string} Time ago string
     */
    getTimeAgo(dateString) {
        const now = new Date();
        const date = new Date(dateString);
        const diffInMinutes = Math.floor((now - date) / (1000 * 60));
        
        if (diffInMinutes < 1) return 'just now';
        if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
        if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
        return `${Math.floor(diffInMinutes / 1440)}d ago`;
    }

    /**
     * Update contact count display
     */
    updateContactCount() {
        const count = this.contacts.length;
        const countElement = document.getElementById('contactCount');
        countElement.textContent = `${count} contact${count !== 1 ? 's' : ''}`;
        
        // Add subtle animation to count changes
        countElement.style.transform = 'scale(1.1)';
        setTimeout(() => {
            countElement.style.transform = 'scale(1)';
        }, 150);
    }

    /**
     * Update search statistics
     * @param {number} count - Number of results
     * @param {string} query - Search query
     */
    updateSearchStats(count, query) {
        const countElement = document.getElementById('contactCount');
        const originalText = countElement.textContent;
        
        countElement.textContent = `${count} result${count !== 1 ? 's' : ''} for "${query}"`;
        countElement.style.color = '#6c757d';
        
        // Reset after 2 seconds
        setTimeout(() => {
            this.updateContactCount();
            countElement.style.color = '';
        }, 2000);
    }

    /**
     * Validate input fields
     * @param {string} name - Contact name
     * @param {string} phone - Phone number
     * @returns {boolean} Validation result
     */
    validateInputs(name, phone) {
        if (!name || !phone) {
            this.showToast('Please fill in all fields', 'warning');
            return false;
        }

        if (name.length < 2) {
            this.showToast('Name must be at least 2 characters long', 'warning');
            return false;
        }

        if (phone.length < 10) {
            this.showToast('Please enter a valid phone number', 'warning');
            return false;
        }

        return true;
    }

    /**
     * Check if phone number is duplicate
     * @param {string} phone - Phone number to check
     * @param {number} excludeId - ID to exclude from check
     * @returns {boolean} True if duplicate
     */
    isDuplicatePhone(phone, excludeId = null) {
        return this.contacts.some(contact => 
            contact.phone === phone && contact.id !== excludeId
        );
    }

    /**
     * Generate unique ID for new contacts
     * @returns {number} Unique ID
     */
    generateId() {
        return Date.now() + Math.random() * 1000;
    }

    /**
     * Add contact with animation
     * @param {Object} contact - Contact to add
     */
    addContactWithAnimation(contact) {
        this.contacts.push(contact);
        this.saveContacts();
        this.renderContacts();
        this.updateContactCount();
        
        // Highlight the new contact
        setTimeout(() => {
            const newContactElement = document.querySelector(`[data-id="${contact.id}"]`);
            if (newContactElement) {
                newContactElement.style.backgroundColor = '#d4edda';
                setTimeout(() => {
                    newContactElement.style.backgroundColor = '';
                }, 1000);
            }
        }, 100);
    }

    /**
     * Clear the add contact form
     */
    clearAddForm() {
        document.getElementById('contactName').value = '';
        document.getElementById('contactPhone').value = '';
    }

    /**
     * Hide edit modal
     */
    hideEditModal() {
        const modal = bootstrap.Modal.getInstance(document.getElementById('editModal'));
        if (modal) {
            modal.hide();
        }
    }

    /**
     * Escape HTML to prevent XSS
     * @param {string} text - Text to escape
     * @returns {string} Escaped HTML
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Show toast notification
     * @param {string} message - Message to display
     * @param {string} type - Toast type (success, warning, error, info)
     */
    showToast(message, type = 'info') {
        const toastElement = document.getElementById('toast');
        const toastMessage = document.getElementById('toastMessage');
        
        // Icon mapping for different toast types
        const iconMap = {
            'success': 'fas fa-check-circle text-success',
            'warning': 'fas fa-exclamation-triangle text-warning',
            'error': 'fas fa-times-circle text-danger',
            'info': 'fas fa-info-circle text-primary'
        };
        
        // Update toast icon
        const toastHeader = toastElement.querySelector('.toast-header i');
        toastHeader.className = iconMap[type] + ' me-2';
        
        // Set message and show toast
        toastMessage.textContent = message;
        
        const toast = new bootstrap.Toast(toastElement, {
            delay: type === 'error' ? 5000 : 3000
        });
        toast.show();
    }

    /**
     * Export contacts as JSON (for future enhancement)
     * @returns {string} JSON string of contacts
     */
    exportContacts() {
        return JSON.stringify(this.contacts, null, 2);
    }

    /**
     * Import contacts from JSON (for future enhancement)
     * @param {string} jsonString - JSON string of contacts
     */
    importContacts(jsonString) {
        try {
            const importedContacts = JSON.parse(jsonString);
            if (Array.isArray(importedContacts)) {
                this.contacts = [...this.contacts, ...importedContacts];
                this.saveContacts();
                this.renderContacts();
                this.updateContactCount();
                this.showToast(`Imported ${importedContacts.length} contacts`, 'success');
            }
        } catch (error) {
            this.showToast('Invalid JSON format', 'error');
        }
    }
}

// Global variable to store the contact manager instance
let contactManager;

// Initialize the contact manager when DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    contactManager = new ContactManager();
    
    // Add some helpful console messages for developers
    console.log('📱 Contact Manager initialized successfully!');
    console.log('💡 Try these keyboard shortcuts:');
    console.log('   • Ctrl+/ : Focus search box');
    console.log('   • Escape : Clear search (when search is focused)');
    
    // Add welcome message for first-time users
    setTimeout(() => {
        if (contactManager.contacts.length === 0) {
            contactManager.showToast('Welcome! Start by adding your first contact above.', 'info');
        }
    }, 1000);
});

// Add CSS for contact avatars dynamically
const style = document.createElement('style');
style.textContent = `
    .contact-avatar {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: linear-gradient(45deg, #667eea, #764ba2);
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 14px;
    }
`;
document.head.appendChild(style);