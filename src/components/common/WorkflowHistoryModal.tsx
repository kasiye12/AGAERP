"use client";

import React from "react";
import {
  ApprovalStatusModal,
  ApprovalStatusModalProps,
} from "./ApprovalStatusModal";

export type WorkflowHistoryModalProps = ApprovalStatusModalProps;

export function WorkflowHistoryModal(props: WorkflowHistoryModalProps) {
  return <ApprovalStatusModal {...props} />;
}

export { ApprovalStatusModal };
