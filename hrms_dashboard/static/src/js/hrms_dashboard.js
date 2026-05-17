odoo.define('hrms_dashboard.DashboardRewrite', function (require) {
"use strict";

const ActionMenus = require('web.ActionMenus');
const ComparisonMenu = require('web.ComparisonMenu');
const ActionModel = require('web/static/src/js/views/action_model.js');
const FavoriteMenu = require('web.FavoriteMenu');
const FilterMenu = require('web.FilterMenu');
const GroupByMenu = require('web.GroupByMenu');
const patchMixin = require('web.patchMixin');
const Pager = require('web.Pager');
const SearchBar = require('web.SearchBar');
const { useModel } = require('web/static/src/js/model.js');

const { Component, hooks } = owl;

var concurrency = require('web.concurrency');
var config = require('web.config');
var field_utils = require('web.field_utils');
var time = require('web.time');
var utils = require('web.utils');
var AbstractAction = require('web.AbstractAction');
var ajax = require('web.ajax');
var Dialog = require('web.Dialog');
var field_utils = require('web.field_utils');
var core = require('web.core');
var rpc = require('web.rpc');
var session = require('web.session');
var web_client = require('web.web_client');
var abstractView = require('web.AbstractView');
var _t = core._t;
var QWeb = core.qweb;

const { useRef, useSubEnv } = hooks;


var HrDashboard = AbstractAction.extend({

    template: 'HrDashboardMain',
    cssLibs: [
        '/hrms_dashboard/static/src/css/lib/nv.d3.css'
    ],
    jsLibs: [
        '/hrms_dashboard/static/src/js/lib/d3.min.js'
    ],

     events: {
             'click .hr_payslip':'hr_payslip',
             'click .hr_leave_request_approve': 'leaves_to_approve',
             'click .hr_leave_allocations_approve': 'leave_allocations_to_approve',
             'click .hr_job_application_approve': 'job_applications_to_approve',
             'click .leaves_request_today':'leaves_request_today',
             'click .leaves_request_month':'leaves_request_month',
             'click .hr_payslip':'hr_payslip',
             'click .hr_contract':'hr_contract',
             'click .hr_timesheets': 'hr_timesheets',
             'click .hr_resignation': 'hr_resignation',
             'click .hr_vehicle': 'hr_vehicle',
             'click .hr_it_request': 'hr_it_request',
             'click .leave_request': 'leave_request',
             'click .self_evaluation': 'self_evaluation',
             'click .leave_approve': 'leave_approve',
            //  'click .dashboard_announcement': 'dashboard_announcement',
             'click .allocation_approve': 'allocation_approve',
             'click .convenience_request': 'convenience_request',
             'click .attendance_approve': 'attendance_approve',
             'click .login_broad_factor': 'employee_broad_factor',
            //  'click .employee-details': 'employee-details',
            "click .o_hr_attendance_sign_in_out_icon": function() {
            this.$('.o_hr_attendance_sign_in_out_icon').attr("disabled", "disabled");
            this.update_attendance();
        },
        'click #broad_factor_pdf': 'generate_broad_factor_report',


    },



    init: function(parent, context) {

        this._super(parent, context);
        this.date_range = 'week';  // possible values : 'week', 'month', year'
        this.date_from = moment().subtract(1, 'week');
        this.date_to = moment();
        this.dashboards_templates = ['LoginEmployeeDetails','ManagerDashboard', 'EmployeeDashboard'];
        this.employee_birthday = [];
        this.upcoming_events = [];
        this.announcements = [];
        this.login_employee = [];

    },

    willStart: function(){
        var self = this;
        this.login_employee = {};
        return this._super()
        .then(function() {
            var def0 =  self._rpc({
                    model: 'hr.employee',
                    method: 'check_user_group'
            }).then(function(result) {
                if (result == true){
                    self.is_manager = true;
                }
                else{
                    self.is_manager = false;
                }
            });
            var def1 =  self._rpc({
                    model: 'hr.employee',
                    method: 'get_user_employee_details'
            }).then(function(result) {
                self.login_employee =  result[0];
            });
            var def2 = self._rpc({
                model: "hr.employee",
                method: "get_upcoming",
            })
            .then(function (res) {
                self.employee_birthday = res['birthday'];
                self.upcoming_events = res['event'];
                self.announcements = res['announcement'];
                
            });
        return $.when(def0, def1, def2);
        });
    },


    start: function() {
            console.log("START FUNCTION")
            var self = this;
            this.set("title", 'Dashboard');
            return this._super().then(function() {
                self.update_cp();
                self.render_dashboards();
                self.render_graphs();
                self.$el.parent().addClass('oe_background_grey');
            });
        },

    fetch_data: function() {
        var self = this;
        var def0 =  self._rpc({
                model: 'hr.employee',
                method: 'check_user_group'
        }).then(function(result) {
            if (result == true){
                self.is_manager = true;
            }
            else{
                self.is_manager = false;
            }
        });
        var def1 =  this._rpc({
                model: 'hr.employee',
                method: 'get_user_employee_details'
        }).then(function(result) {
            self.login_employee =  result[0];
        });
        var def2 = self._rpc({
            model: "hr.employee",
            method: "get_upcoming",
        })
        .then(function (res) {
            self.employee_birthday = res['birthday'];
            self.upcoming_events = res['event'];
            self.announcements = res['announcement'];
        });
        return $.when(def0, def1, def2);
    },


    render_dashboards: function() {
        var self = this;
        if (this.login_employee){
            var templates = []
            if( self.is_manager == true){templates = ['LoginEmployeeDetails','ManagerDashboard', 'EmployeeDashboard'];}
            else{ templates = ['LoginEmployeeDetails', 'EmployeeDashboard'];}
            _.each(templates, function(template) {
                self.$('.o_hr_dashboard').append(QWeb.render(template, {widget: self}));
            });
        }
        else{
                self.$('.o_hr_dashboard').append(QWeb.render('EmployeeWarning', {widget: self}));
            }
    },

    render_graphs: function(){
        var self = this;
        self.render_leave_count_graph();
        self.render_leave_count_pie_graph();
    },

    // render_graphs: function(){console.log("RENDER_GRAPHS")
    //     var self = this;
    //     if (this.login_employee){
    //         self.render_department_employee();
    //         // self.render_leave_graph();
    //         self.update_join_resign_trends();
    //         self.update_monthly_attrition();
    //         self.update_leave_trend();
    //     }
    // },

    // on_reverse_breadcrumb: function() {console.log("ON_REVERSE_BREADCRUMB")
    //     var self = this;
    //     web_client.do_push_state({});
    //     this.update_cp();
    //     this.fetch_data().then(function() {
    //         self.$('.o_hr_dashboard').empty();
    //         self.render_dashboards();
    //         self.render_graphs();
    //     });
    // },

    update_cp: function() {
        var self = this;
    },

    get_emp_image_url: function(employee){
        return window.location.origin + '/web/image?model=hr.employee&field=image_1920&id='+employee;
    },

    update_attendance: function () {
        var self = this;
        this._rpc({
            model: 'hr.employee',
            method: 'attendance_manual',
            args: [[self.login_employee.id], 'hr_attendance.hr_attendance_action_my_attendances'],
        })
        .then(function(result) {
            var attendance_state =self.login_employee.attendance_state;
            var message = ''
            var action_client = {
                type: "ir.actions.client",
                name: _t('Dashboard '),
                tag: 'hr_dashboard',
            };
            self.do_action(action_client, {clear_breadcrumbs: true});
            if (attendance_state == 'checked_in'){
                message = 'Checked Out'
            }
            else if (attendance_state == 'checked_out'){
                message = 'Checked In'
            }
            self.trigger_up('show_effect', {
                message: _t("Successfully " + message),
                type: 'rainbow_man'
            });
        });

    },

     //events

        hr_payslip: function(ev){
            var self = this;
            ev.stopPropagation();
            ev.preventDefault();
//            var $action = $(ev.currentTarget);
            console.log('entered function hr payslip')

            var options = {
                on_reverse_breadcrumb: this.on_reverse_breadcrumb,
            };

            this.do_action({
                name: _t("Employee Payslips"),
                type: 'ir.actions.act_window',
                res_model: 'hr.payslip',
                view_mode: 'tree,form,calendar',
                views: [[false, 'list'],[false, 'form']],
                domain: [['employee_id','=', this.login_employee.id]],
                target: 'current' //self on some of them
            }, {
                    on_reverse_breadcrumb: this.on_reverse_breadcrumb
            });
        },

        leaves_to_approve: function(e) {
        console.log("leaves_to_approve")
        var self = this;
        e.stopPropagation();
        e.preventDefault();

        var options = {
            on_reverse_breadcrumb: this.on_reverse_breadcrumb,
        };
        this.do_action({
            name: _t("Leave Request"),
            type: 'ir.actions.act_window',
            res_model: 'hr.leave',
            view_mode: 'tree,form,calendar',
            views: [[false, 'list'],[false, 'form']],
            domain: [['state','in',['confirm','validate1']]],
            target: 'current'
        }, options)
    },

    //employee broad factor

     employee_broad_factor: function(e) {

        var self = this;
        e.stopPropagation();
        e.preventDefault();
        var options = {
            on_reverse_breadcrumb: this.on_reverse_breadcrumb,
        };
        var today = new Date();

        var dd = String(today.getDate()).padStart(2, '0');
        var mm = String(today.getMonth() + 1).padStart(2, '0'); //January is 0!
        var yyyy = today.getFullYear();

//        today = mm + '/' + dd + '/' + yyyy;

        this.do_action({
            name: _t("Leave Request"),
            type: 'ir.actions.act_window',
            res_model: 'hr.leave',
            view_mode: 'tree,form,calendar',
            views: [[false, 'list'],[false, 'form']],
            domain: [['state','in',['validate']],['employee_id','=', this.login_employee.id],['date_to','<=',today]],
            target: 'current',
            context:{'order':'duration_display'}
        }, options)

    },

    //hr timesheets
    hr_timesheets: function(e) {
         var self = this;
        e.stopPropagation();
        e.preventDefault();
        var options = {
            on_reverse_breadcrumb: this.on_reverse_breadcrumb,
        };
        this.do_action({
            name: _t("Timesheets"),
            type: 'ir.actions.act_window',
            res_model: 'account.analytic.line',
            view_mode: 'tree,form',
            views: [[false, 'list'], [false, 'form']],
            context: {
                'search_default_month': true,
            },
            domain: [['employee_id','=', this.login_employee.id]],
            target: 'current'
        }, options).then(function () {
            window.location.reload();
        });
    },

    hr_resignation: function(e) {
        var self = this;
       e.stopPropagation();
       e.preventDefault();
       var options = {
           on_reverse_breadcrumb: this.on_reverse_breadcrumb,
       };
       this.do_action({
           name: _t("Resignation"),
           type: 'ir.actions.act_window',
           res_model: 'hr.resignation',
           view_mode: 'tree,form',
           views: [[false, 'list'], [false, 'form']],
           context: {
               'search_default_month': true,
           },
           domain: [['employee_id','=', this.login_employee.id]],
           target: 'current'
       }, options).then(function () {
           window.location.reload();
       });
   },

//    dashboard announcement
   dashboard_announcement: function(e) {
    var self = this;
    e.stopPropagation();
    e.preventDefault();
    var options = {
        on_reverse_breadcrumb: this.on_reverse_breadcrumb,
    };

    var currentDate = new Date().toISOString().split("T")[0]; // Get current date in 'YYYY-MM-DD' format

    var domain = [
        ['date_end', '>=', currentDate], 
        ['date_start', '<=', currentDate],
    ];

    var action = {
        name: _t("Announcement"),
        type: 'ir.actions.act_window',
        res_model: 'hr.announcement',
        view_mode: 'tree,form',
        views: [[false, 'list'], [false, 'form']],
        context: {
            'search_default_month': true,
        },
        domain: domain,
        target: 'current'
    };

    this.do_action(action, options).then(function () {
        window.location.reload();
    });
},



    // hr_vehicle 
    hr_vehicle: function(e) {
        var self = this;
       e.stopPropagation();
       e.preventDefault();
       var options = {
           on_reverse_breadcrumb: this.on_reverse_breadcrumb,
       };
       var user_id = this.getSession().uid;
       this.do_action({
           name: _t("Vehicle"),
           type: 'ir.actions.act_window',
           res_model: 'employee.fleet',
           view_mode: 'tree,form',
           views: [[false, 'list'], [false, 'form']],
           domain: [['employee','=', user_id]],
           target: 'current'
       }, options).then(function () {
        window.location.reload();
    });
   },

       // it_request
       hr_it_request: function(e) {
        var self = this;
       e.stopPropagation();
       e.preventDefault();
       var options = {
           on_reverse_breadcrumb: this.on_reverse_breadcrumb,
       };
       this.do_action({
           name: _t("Requisition Request"),
           type: 'ir.actions.act_window',
           res_model: 'my.equipment.request',
           view_mode: 'tree,form',
           views: [[false, 'list'], [false, 'form']],
           context: {
               'search_default_month': true,
           },
           domain: [['employee_id','=', this.login_employee.id]],
           target: 'current'
       }, options).then(function () {
        window.location.reload();
    });
   },

    leave_request: function(e) {
        var self = this;
        e.stopPropagation();
        e.preventDefault();
        var options = {
            on_reverse_breadcrumb: this.on_reverse_breadcrumb,
        };
        var user_id = this.getSession().uid;
    
        // Fetch the view ID asynchronously using an RPC call
        this._rpc({
            model: 'ir.model.data',
            method: 'xmlid_to_res_id',
            args: ['hr_holidays.hr_leave_view_form'] 
        }).then(function(result) {
            var viewId = result;
            self.do_action({
                name: _t("Leave Request"),
                type: 'ir.actions.act_window',
                res_model: 'hr.leave',
                view_mode: 'tree,form',
                views: [
                    [false, 'list'],
                    [viewId, 'form']
                ],
                context: {},
                domain: [['user_id', '=', user_id]],
                target: 'current'
            }, options).then(function () {
                window.location.reload();
            });
        });
    },
        // convenience_request
            convenience_request: function(e) {
            var self = this;
            e.stopPropagation();
            e.preventDefault();
            var options = {
                on_reverse_breadcrumb: this.on_reverse_breadcrumb,
            };
            this.do_action({
                name: _t("Conveyance Request"),
                type: 'ir.actions.act_window',
                res_model: 'hr.employee.convenience.request',
                view_mode: 'tree,form',
                views: [[false, 'list'], [false, 'form']],
                context: {
                    'search_default_month': true,
                },
                domain: [['employee_id','=', this.login_employee.id]],
                target: 'current'
            }, options).then(function () {
                window.location.reload();
            });
        },


        // self_evaluation
            self_evaluation: function(e) {
            var self = this;
            e.stopPropagation();
            e.preventDefault();
            var options = {
                on_reverse_breadcrumb: this.on_reverse_breadcrumb,
            };
            this.do_action({
                name: _t("Self Evaluation"),
                type: 'ir.actions.act_window',
                res_model: 'hr.employee.promotion.request',
                view_mode: 'tree,form',
                views: [[false, 'list'], [false, 'form']],
                context: {
                    'search_default_month': true,
                },
                domain: [['employee_id','=', this.login_employee.id]],
                target: 'current'
            }, options).then(function () {
                window.location.reload();
            });
        },

        // leave_approve
        leave_approve: function(e) {
                var self = this;
                e.stopPropagation();
                e.preventDefault();
                var options = {
                    on_reverse_breadcrumb: this.on_reverse_breadcrumb,
                };
                var domain = [['state', '=', 'requested'], ['leave_approval_ids.user_id', '=', self.getSession().user_id]];
                this.do_action({
                    name: _t("Leave Approve"),
                    type: 'ir.actions.act_window',
                    res_model: 'hr.leave',
                    view_mode: 'tree,form',
                    views: [[false, 'list'], [false, 'form']],
                    context: {
                        'search_default_month': true,
                    },
                    domain: domain,
                    target: 'current'
                }, options).then(function () {
                    window.location.reload();
                });
            },

        // leave_allocation approve 
        allocation_approve: function(e) {
                var self = this;
                e.stopPropagation();
                e.preventDefault();
                var options = {
                    on_reverse_breadcrumb: this.on_reverse_breadcrumb,
                };
                this.do_action({
                    name: _t("Leave Allocation Approve"),
                    type: 'ir.actions.act_window',
                    res_model: 'hr.leave.allocation',
                    view_mode: 'tree,form',
                    views: [[false, 'list'], [false, 'form']],
                    context: {
                        'search_default_month': true,
                    },
                    domain: [['state','in',['confirm', 'validate1']]],
                    target: 'current'
                }, options).then(function () {
                    window.location.reload();
                });
            },

            attendance_approve: function(e) {
                var self = this;
                e.stopPropagation();
                e.preventDefault();
                var options = {
                    on_reverse_breadcrumb: this.on_reverse_breadcrumb,
                };
                this.do_action({
                    name: _t("Attendance Approve"),
                    type: 'ir.actions.act_window',
                    res_model: 'attendance.regular',
                    view_mode: 'tree,form',
                    views: [[false, 'list'], [false, 'form']],
                    context: {
                        'search_default_month': true,
                    },
                    domain: [['state_select','=','requested']],
                    target: 'current'
                }, options).then(function () {
                    window.location.reload();
                });
            },
    //Contracts
    hr_contract: function(e){
            var self = this;
            e.stopPropagation();
            e.preventDefault();
            session.user_has_group('hr.group_hr_manager').then(function(has_group){
                if(has_group){
                    var options = {
                        on_reverse_breadcrumb: self.on_reverse_breadcrumb,
                    };
                    self.do_action({
                        name: _t("Contracts"),
                        type: 'ir.actions.act_window',
                        res_model: 'hr.contract',
                        view_mode: 'tree,form,calendar',
                        views: [[false, 'list'],[false, 'form']],
                        context: {
                            'search_default_employee_id': self.login_employee.id,
                        },
                        target: 'current'
                    })
                }
            });

        },

    //leave request today
    leaves_request_today: function(e) {
        var self = this;
        var date = new Date();
        e.stopPropagation();
        e.preventDefault();
        var options = {
            on_reverse_breadcrumb: this.on_reverse_breadcrumb,
        };
        this.do_action({
            name: _t("Leaves Today"),
            type: 'ir.actions.act_window',
            res_model: 'hr.leave',
            view_mode: 'tree,form,calendar',
            views: [[false, 'list'],[false, 'form']],
            domain: [['date_from','<=', date], ['date_to', '>=', date], ['state','=','validate']],
            target: 'current'
        }, options)
    },

    //leave requests this month

    leaves_request_month: function(e) {
        var self = this;
        e.stopPropagation();
        e.preventDefault();
        var options = {
            on_reverse_breadcrumb: this.on_reverse_breadcrumb,
        };
        var date = new Date();
        var firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
        var lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);
        var fday = firstDay.toJSON().slice(0,10).replace(/-/g,'-');
        var lday = lastDay.toJSON().slice(0,10).replace(/-/g,'-');
        this.do_action({
            name: _t("This Month Leaves"),
            type: 'ir.actions.act_window',
            res_model: 'hr.leave',
            view_mode: 'tree,form,calendar',
            views: [[false, 'list'],[false, 'form']],
            domain: [['date_from','>', fday],['state','=','validate'],['date_from','<', lday]],
            target: 'current'
        }, options)
    },

    leave_allocations_to_approve: function(e) {
        var self = this;
        e.stopPropagation();
        e.preventDefault();
        var options = {
            on_reverse_breadcrumb: this.on_reverse_breadcrumb,
        };
        this.do_action({
            name: _t("Leave Allocation Request"),
            type: 'ir.actions.act_window',
            res_model: 'hr.leave.allocation',
            view_mode: 'tree,form,calendar',
            views: [[false, 'list'],[false, 'form']],
            domain: [['state','in',['confirm', 'validate1']]],
            target: 'current'
        }, options)
    },

    job_applications_to_approve: function(event){
        var self = this;
        event.stopPropagation();
        event.preventDefault();
        var options = {
            on_reverse_breadcrumb: this.on_reverse_breadcrumb,
        };
        this.do_action({
            name: _t("Applications"),
            type: 'ir.actions.act_window',
            res_model: 'hr.applicant',
            view_mode: 'tree,kanban,form,pivot,graph,calendar',
            views: [[false, 'list'],[false, 'kanban'],[false, 'form'],
                    [false, 'pivot'],[false, 'graph'],[false, 'calendar']],
            context: {},
            target: 'current'
        }, options)
    },

    //End Events


    render_department_employee:function(){
        var self = this;
        var w = 200;
        var h = 200;
        var r = h/2;
        var elem = this.$('.emp_graph');
//        var colors = ['#ff8762', '#5ebade', '#b298e1', '#70cac1', '#cf2030'];
        var colors = ['#70cac1', '#659d4e', '#208cc2', '#4d6cb1', '#584999', '#8e559e', '#cf3650', '#f65337', '#fe7139',
        '#ffa433', '#ffc25b', '#f8e54b'];
        var color = d3.scale.ordinal().range(colors);
        rpc.query({
            model: "hr.employee",
            method: "get_dept_employee",
        }).then(function (data) {
            var segColor = {};
            var vis = d3.select(elem[0]).append("svg:svg").data([data]).attr("width", w).attr("height", h).append("svg:g").attr("transform", "translate(" + r + "," + r + ")");
            var pie = d3.layout.pie().value(function(d){return d.value;});
            var arc = d3.svg.arc().outerRadius(r);
            var arcs = vis.selectAll("g.slice").data(pie).enter().append("svg:g").attr("class", "slice");
            arcs.append("svg:path")
                .attr("fill", function(d, i){
                    return color(i);
                })
                .attr("d", function (d) {
                    return arc(d);
                });

            var legend = d3.select(elem[0]).append("table").attr('class','legend');

            // create one row per segment.
            var tr = legend.append("tbody").selectAll("tr").data(data).enter().append("tr");

            // create the first column for each segment.
            tr.append("td").append("svg").attr("width", '16').attr("height", '16').append("rect")
                .attr("width", '16').attr("height", '16')
                .attr("fill",function(d, i){ return color(i) });

            // create the second column for each segment.
            tr.append("td").text(function(d){ return d.label;});

            // create the third column for each segment.
            tr.append("td").attr("class",'legendFreq')
                .text(function(d){ return d.value;});



        });

    },

    render_leave_count_graph: function () {
        var self = this;
        var ctx = self.$(".employee_leave_count");
    
        rpc.query({
            model: "hr.employee",
            method: "get_leave_data",
        }).then(function (data) {
            var datasets = [{
                data: data.map(record => record.value),
                backgroundColor: data.map(record => record.color),
                borderColor: data.map(record => record.color),
                borderWidth: 1
            }];
    
            var chartData = {
                datasets: datasets,
                labels: data.map(record => record.label)
            };
    
            var options = {
                responsive: true,
                title: false,
                maintainAspectRatio: true,
                legend: {
                    display: false,
                    position: 'bottom'
                },
                scales: {
                    yAxes: [{
                        display: true,
                        ticks: {
                            beginAtZero: true
                        }
                    }]
                }
            };
    
            var chart = new Chart(ctx, {
                type: "horizontalBar",
                data: chartData,
                options: options
            });
        });
    },

    render_leave_count_pie_graph: function () {
        var self = this;
        var ctx = self.$(".employee_leave_pie");
    
        rpc.query({
            model: "hr.employee",
            method: "get_leave_data",
        }).then(function (data) {
            var datasets = [{
                data: data.map(record => record.value),
                backgroundColor: data.map(record => record.color),
                borderColor: data.map(record => record.color),
                borderWidth: 1
            }];
    
            var chartData = {
                datasets: datasets,
                labels: data.map(record => record.label)
            };
    
            var options = {
                responsive: true,
                title: false,
                maintainAspectRatio: true,
                legend: {
                    display: true,
                    position: 'top'
                },
                scales: {
                    yAxes: [{
                        display: true,
                        ticks: {
                            beginAtZero: true
                        }
                    }]
                }
            };
    
            var chart = new Chart(ctx, {
                type: "doughnut",
                data: chartData,
                options: options
            });
        });
    },
    
    update_join_resign_trends: function(){
        var elem = this.$('.join_resign_trend');
        var colors = ['#70cac1', '#659d4e', '#208cc2', '#4d6cb1', '#584999', '#8e559e', '#cf3650', '#f65337', '#fe7139',
        '#ffa433', '#ffc25b', '#f8e54b'];
        var color = d3.scale.ordinal().range(colors);
        rpc.query({
            model: "hr.employee",
            method: "join_resign_trends",
        }).then(function (data) {
            data.forEach(function(d) {
              d.values.forEach(function(d) {
                d.l_month = d.l_month;
                d.count = +d.count;
              });
            });
            var margin = {top: 30, right: 10, bottom: 30, left: 30},
                width = 400 - margin.left - margin.right,
                height = 250 - margin.top - margin.bottom;

            // Set the ranges
            var x = d3.scale.ordinal()
                .rangeRoundBands([0, width], 1);

            var y = d3.scale.linear()
                .range([height, 0]);

            // Define the axes
            var xAxis = d3.svg.axis().scale(x)
                .orient("bottom");

            var yAxis = d3.svg.axis().scale(y)
                .orient("left").ticks(5);

            x.domain(data[0].values.map(function(d) { return d.l_month; }));
            y.domain([0, d3.max(data[0].values, d => d.count)])

            var svg = d3.select(elem[0]).append("svg")
                .attr("width", width + margin.left + margin.right)
                .attr("height", height + margin.top + margin.bottom)
                .append("g")
                .attr("transform", "translate(" + margin.left + "," + margin.top + ")");

            // Add the X Axis
            svg.append("g")
                .attr("class", "x axis")
                .attr("transform", "translate(0," + height + ")")
                .call(xAxis);

            // Add the Y Axis
            svg.append("g")
                .attr("class", "y axis")
                .call(yAxis);


            var line = d3.svg.line()
                .x(function(d) {return x(d.l_month); })
                .y(function(d) {return y(d.count); });

            let lines = svg.append('g')
              .attr('class', 'lines');

            lines.selectAll('.line-group')
                .data(data).enter()
                .append('g')
                .attr('class', 'line-group')
                .append('path')
                .attr('class', 'line')
                .attr('d', function(d) { return line(d.values); })
                .style('stroke', (d, i) => color(i));

            lines.selectAll("circle-group")
                .data(data).enter()
                .append("g")
                .selectAll("circle")
                .data(function(d) { return d.values;}).enter()
                .append("g")
                .attr("class", "circle")
                .append("circle")
                .attr("cx", function(d) { return x(d.l_month)})
                .attr("cy", function(d) { return y(d.count)})
                .attr("r", 3);

            var legend = d3.select(elem[0]).append("div").attr('class','legend');

            var tr = legend.selectAll("div").data(data).enter().append("div");

            tr.append("span").attr('class','legend_col').append("svg").attr("width", '16').attr("height", '16').append("rect")
                .attr("width", '16').attr("height", '16')
                .attr("fill",function(d, i){ return color(i) });

            tr.append("span").attr('class','legend_col').text(function(d){ return d.name;});
        });
    },

   });

    core.action_registry.add('hr_dashboard', HrDashboard);

return HrDashboard;

});