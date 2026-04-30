sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/core/Fragment",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "employeetimemanagement/util/TimeFormatter"
], function (Controller, Filter, FilterOperator, Fragment, MessageBox, MessageToast, TimeFormatter) {
    "use strict";

    return Controller.extend("employeetimemanagement.controller.TimeManagement", {

        onInit: function () {
            this.getOwnerComponent().getRouter()
                .getRoute("RouteTimeManagement")
                .attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function (oEvent) {
            this._sEmployeeId = oEvent.getParameter("arguments").employeeId;
            this._loadActiveSession();
        },

        _loadActiveSession: function () {
            const oModel = this.getView().getModel();
            oModel.read("/TimeRecordSet", {
                filters: [new Filter("EmployeeId", FilterOperator.EQ, this._sEmployeeId)],
                success: (oData) => {
                    const activeLog = oData.results.find(r => !r.Inactive);
                    if (activeLog) {
                        this._oActiveLog = activeLog;
                        this._setCircleState(true);
                        this._startElapsedTimer(activeLog.ClockIn);
                    } else {
                        this._oActiveLog = null;
                        this._setCircleState(false);
                    }
                }
            });
        },

        _setCircleState: function (bActive) {
            const oBtn   = this.byId("btnCircle");
            const oTimer = this.byId("txtTimer");
            const oBundle = this.getView().getModel("i18n").getResourceBundle();

            if (bActive) {
                oBtn.removeStyleClass("tmStart");
                oBtn.addStyleClass("tmEnd");
                oBtn.setText(oBundle.getText("stop"));
                oTimer.setVisible(true);
            } else {
                oBtn.removeStyleClass("tmEnd");
                oBtn.addStyleClass("tmStart");
                oBtn.setText(oBundle.getText("start"));
                oTimer.setVisible(false);
                this._stopElapsedTimer();
            }
        },

        onCirclePress: function () {
            if (this._oActiveLog) {
                this._stopSession();
            } else {
                this._openStartDialog();
            }
        },

        _openStartDialog: function () {
            if (!this._oStartDialog) {
                Fragment.load({
                    id: this.getView().getId(),
                    name: "employeetimemanagement.fragment.StartSession",
                    controller: this
                }).then((oDialog) => {
                    this._oStartDialog = oDialog;
                    this.getView().addDependent(oDialog);
                    this._bindClientComboBox();
                    oDialog.open();
                });
            } else {
                this._bindClientComboBox();
                this._oStartDialog.open();
            }
        },

        _bindClientComboBox: function () {
            const oCb = this.byId("cbClientStart");
            if (oCb && !oCb.getBinding("items")) {
                oCb.bindItems({
                    path: "/EmployeeClientSet",
                    filters: [new Filter("EmployeeId", FilterOperator.EQ, this._sEmployeeId)],
                    template: new sap.ui.core.ListItem({ key: "{ClientId}", text: "{ClientName}" })
                });
            }
        },

        onConfirmStart: function () {
            const oCb    = this.byId("cbClientStart");
            const oInput = this.byId("inpTaskDescription");

            if (!oCb.getSelectedKey()) {
                MessageToast.show("Please select a client");
                return;
            }
            if (!oInput.getValue()) {
                MessageToast.show("Please enter a task");
                return;
            }

            const oModel   = this.getView().getModel();
            const oPayload = {
                EmployeeId: this._sEmployeeId,
                WorkDate:   TimeFormatter.toODataDate(new Date()),
                ClockIn:    TimeFormatter.toODataTimeNow(),
                Inactive:   false,
                ClientId:   oCb.getSelectedKey(),
                TaskDesc:   oInput.getValue()
            };

            oModel.create("/TimeRecordSet", oPayload, {
                success: (oData) => {
                    this._oActiveLog = oData;
                    this._oStartDialog.close();
                    this._setCircleState(true);
                    this._startElapsedTimer(new Date());
                    oModel.refresh();
                },
                error: () => MessageBox.error("Failed to start session")
            });
        },

        onCancelStart: function () {
            this._oStartDialog.close();
        },

        _stopSession: function () {
            const oModel = this.getView().getModel();
            oModel.update(
                `/TimeRecordSet('${this._oActiveLog.LogId}')`,
                { ClockOut: TimeFormatter.toODataTimeNow(), Inactive: true },
                {
                    success: () => {
                        this._oActiveLog = null;
                        this._setCircleState(false);
                        oModel.refresh();
                    },
                    error: () => MessageBox.error("Failed to stop session")
                }
            );
        },

        onNavigateToRecords: function () {
            this.getOwnerComponent().getRouter().navTo("RouteTimeRecordTable", {
                employeeId: this._sEmployeeId
            });
        },

        onLogout: function () {
            this._stopElapsedTimer();
            this._oActiveLog = null;
            this.getOwnerComponent().getModel("user").setData({});
            this.getOwnerComponent().getRouter().navTo("RouteLogin");
        },

        onAddManually: function () {
            this.getOwnerComponent().getRouter().navTo("RouteManualEntry", {
                employeeId: this._sEmployeeId
            });
        },

        _startElapsedTimer: function (clockIn) {
            clearInterval(this._timerInterval);
            this._startDate = clockIn instanceof Date
                ? clockIn
                : TimeFormatter.toDateFromODataTime(clockIn);

            const oTimer = this.byId("txtTimer");
            oTimer.setText(TimeFormatter.formatElapsed(this._startDate));
            this._timerInterval = setInterval(() => {
                oTimer.setText(TimeFormatter.formatElapsed(this._startDate));
            }, 1000);
        },

        _stopElapsedTimer: function () {
            clearInterval(this._timerInterval);
            this._timerInterval = null;
        }
    });
});
