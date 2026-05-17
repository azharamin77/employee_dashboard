odoo.define('hrms_dashboard.user', function (require) {
    "use strict";
  
    var AbstractAction = require('web.AbstractAction');
    var core = require('web.core');
    var qweb = core.qweb;
    var DashboardRewrite = require('hrms_dashboard.DashboardRewrite');
  
    DashboardRewrite.include({
        willStart: function () {
            console.log("START FUNCTION USER")
            var self = this;
            return this._super().then(function () {
                self.find_user();
            });
        },
  
        start: function() {
            console.log("START USER FUNCTION")
            var self = this; // Add this line to capture the 'this' context
            return this._super().then(function() {
                
            });
        },
  
  
        render_dashboards: function () {
            this._super();
  
        },
  
        find_user: function () {
            var session = require('web.session');
            session.user_has_group('hrms_dashboard.group_hrms_hr').then(function (hrGroup) {
                console.log("HAS GROUP", hrGroup)
                if (hrGroup) {
                    console.log('User belongs to the group_hrms_hr group.');
                    // console.log('Selected Button', $('.test-button'))
                    // $('.test-button').append('ABC');
  
                } else {
                    console.log('User belongs to the group_hrms_public group.');
                    function checkButtonElement() {
                        var existingButtons = document.querySelectorAll('.hr_marking_system, .leave_approve, .allocation_approve, .attendance_approve');
                        // var existingButton = document.querySelector('.hr_manager_mark'); // Select the button within .test-button
                        // var LeaveExistingButton = document.querySelector('.leave_approve'); // Select the button within .test-button
                        // var AllocationExistingButton = document.querySelector('.allocation_approve'); // Select the button within .test-button
                        // var AttendanceExistingButton = document.querySelector('.attendance_approve'); // Select the button within .test-button
                        // existingButton.remove()
                        
                        if (existingButtons.length > 0) {
                            console.log('Button elements found:', existingButtons);
                            
                            // Iterate through each element and remove it
                            existingButtons.forEach(function(button) {
                                button.remove();
                            });
                        }else {
                            console.log('Button element not found, waiting...');
                            setTimeout(checkButtonElement, .001); // Check again in 100 milliseconds
                        }
                        // if (LeaveExistingButton) {
                        //     console.log('Button element found:', LeaveExistingButton);
                        //     // Your code for users not in the 'group_hrms_user' group goes here
                        //     LeaveExistingButton.remove()
                        // } else {
                        //     console.log('Button element not found, waiting...');
                        //     setTimeout(checkButtonElement, .001); // Check again in 100 milliseconds
                        // }
                        // if (AllocationExistingButton) {
                        //     console.log('Button element found:', existingButton);
                        //     // Your code for users not in the 'group_hrms_user' group goes here
                        //     AllocationExistingButton.remove()
                        // } else {
                        //     console.log('Button element not found, waiting...');
                        //     // setTimeout(checkButtonElement, .001); // Check again in 100 milliseconds
                        // }
                        // if (AttendanceExistingButton) {
                        //     console.log('Button element found:', existingButton);
                        //     // Your code for users not in the 'group_hrms_user' group goes here
                        //     AttendanceExistingButton.remove()
                        // } else {
                        //     console.log('Button element not found, waiting...');
                        //     // setTimeout(checkButtonElement, .001); // Check again in 100 milliseconds
                        // }
                    }
            
                    // Start checking for the button element
                    checkButtonElement();
                }
            });
        },
  
        
    });
    
  });