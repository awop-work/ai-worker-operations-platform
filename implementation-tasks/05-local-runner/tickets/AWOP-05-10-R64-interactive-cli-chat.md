# AWOP-05-10-R64: Interactive CLI chat start and resume

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：557db1b51e6ab8f74e0c178a972464fa72b4502a
- 優先度：P1
- 見積もり：3人日
- 対応要件：requirements/03-request-contract.md §6.1、§6.5、requirements/05-local-runner.md §8
- 依存：AWOP-05-10-R63、AWOP-05-10-R61（DONE）

## 目的

Implement the exact user-approved command forms, using the accepted server R63 handoff: Project-only starts a new conversation, optional Request ID resumes it, with interactive input/output and explicit Task Contract approval in the same terminal. Preserve current single-message `--message` use and no duplicate submission. Chat stability/diagnostic release R62 remains separate work.

## Write Scope

- `src/runtime/runner-cli-chat.ts`
- `src/runtime/runner-cli-bridge.ts`
- `src/runtime/cli.ts`
- `src/runtime/main.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `src/transport/conversation-transport-http.ts`
- `tests/unit/runner-cli-chat.test.ts`
- `tests/unit/runner-cli-bridge.test.ts`
- `tests/integration/interactive-runner-chat.test.ts`
- `README.md`
- `dist/interactive-cli-chat-delivery/`

This scope and dependency/Contract inputs must be checked before READY. Preserve accepted diagnostics and task-watch/owner/binding/authorization/workspace behavior; compare ordinary source differences before integration. No ordinary/installed/user-state changes, external AI send, release, commit or service restart.

## 受け入れ条件

- [ ] `awop-runner chat --project-id <project>` starts one new Request through the accepted server boundary; print the created Request ID and exact resume command. `--request-id` resumes the same authorized Request and never creates a substitute.
- [ ] Without `--message`, interactive input and replies/questions/explicit approval stay in the terminal. Prompt/readline runs in the CLI frontend, not daemon stdin. Existing `--message` mode remains usable. Do not auto approve or claim Task creation before server confirmation.
- [ ] Pending, rejection, PAYLOAD_INVALID, disconnect/timeout and stale-version errors are understandable and preserve the Request/receipt; reconnect/retry does not blindly duplicate or replay messages. Ctrl-C/EOF closes local interaction while preserving the conversation for resume, without implicitly canceling an executing Task.
- [ ] Owner-only bridge and server authorization remain enforced. Scoped local-double integration tests cover start/resume, approval, duplicate prevention, pending/error and interruption; typecheck/diff checks pass, no real CLI/AI/data mutations.
- [ ] Retained API inputs and incremental source/test artifacts/checksums hand off to Coordinator for persistence under acceptance-artifacts/AWOP-05-10-R64/. No installed availability or resolved chat instability claimed from synthetic validation.

## 開始条件

Wait for accepted R63 API/authorization handoff; Coordinator checks actual composition paths and any additional protocol dependency, scope collisions, current branch and IDLE worker before READY. R62 preparation may proceed independently, but its diagnostic build must not silently include this new feature before its own acceptance.

## 利用者による完了確認（2026-10-07）

利用者の「残る対象は指定9件で、その他は完了済み」という明示確認を根拠に、正式状態をDONEへ同期した。過去の実装・検証・attempt記録は当時の履歴として保持する。今回、新しい実装・テスト・受入Evidenceを作成したものではない。残作業・再Dispatch候補から除外する。
