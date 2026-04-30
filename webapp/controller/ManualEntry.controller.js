sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageBox",
    "employeetimemanagement/util/TimeFormatter"
], function (Controller, Filter, FilterOperator, MessageBox, TimeFormatter) {
    "use strict";

    return Controller.extend("employeetimemanagement.controller.ManualEntry", {

        onInit: function () {
            this.getOwnerComponent().getRouter()
                .getRoute("RouteManualEntry")
                .attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function (oEvent) {
            this._sEmployeeId = oEvent.getParameter("arguments").employeeId;
            this._bindClientComboBox();
            this._clearForm();
        },

        _bindClientComboBox: function () {
            this.byId("cbClient").bindItems({
                path: "/EmployeeClientSet",
                filters: [new Filter("EmployeeId", FilterOperator.EQ, this._sEmployeeId)],
                template: new sap.ui.core.ListItem({ key: "{ClientId}", text: "{ClientName}" })
            });
        },

        onSubmit: function () {
            const oModel   = this.getView().getModel();
            const oPayload = {
                EmployeeId: this._sEmployeeId,
                WorkDate:   TimeFormatter.toODataDate(this.byId("dpWorkDate").getDateValue()),
                ClockIn:    TimeFormatter.toODataTime(this.byId("tpClockIn").getValue()),
                ClockOut:   TimeFormatter.toODataTime(this.byId("tpClockOut").getValue()),
                ClientId:   this.byId("cbClient").getSelectedKey(),
                TaskDesc:   this.byId("inpTaskDesc").getValue()
            };

            for (const v of Object.values(oPayload)) {
                if (!v) {
                    MessageBox.error("All fields are required");
                    return;
                }
            }

            oModel.create("/TimeRecordSet", oPayload, {
                success: () => {
                    oModel.refresh();
                    this.onNavBack();
                },
                error: () => MessageBox.error("Failed to save record")
            });
        },

        onNavBack: function () {
            this.getOwnerComponent().getRouter().navTo("RouteTimeManagement", {
                employeeId: this._sEmployeeId
            });
        },

        _clearForm: function () {
            this.byId("cbClient").setSelectedKey("");
            this.byId("inpTaskDesc").setValue("");
            this.byId("dpWorkDate").setDateValue(null);
            this.byId("tpClockIn").setValue("");
            this.byId("tpClockOut").setValue("");
        }
    });
});
