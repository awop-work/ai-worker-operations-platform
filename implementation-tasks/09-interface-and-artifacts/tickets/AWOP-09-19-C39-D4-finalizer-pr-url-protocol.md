# AWOP-09-19-C39-D4: Finalizer結果に確認済みPR URLを含める

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2、利用者の2026-09-27画面指摘
- 親：AWOP-09-19-C39
- 依存：AWOP-09-19-C11-D0-R2
- 所有Repository：`awop-protocol`

## 目的

Runnerが実際に確認したDraft PRのURLを、PR番号とともにControl Planeへ配送・保存できる契約にする。

## Write Scope

- `runner-api/runner-protocol-contract.ts`のFinalizer結果契約
- `tests/runner-protocol-contract.test.ts`のParse／Serialize／一致Test

## 対象

- [x] 成功した`DRAFT_PR`結果のCompletionに確認済みPR URLを含める
- [x] HTTPS URL、Credentialなし、PR番号との一致を検証し、不正値を拒否する
- [x] COMMIT／PUSHとSAFE_STOPPEDの契約、Result Identity、再送一致判定を保つ

## 受け入れ条件

- [x] URLありの成功結果がParse／Serialize／Command照合を通り、番号不一致・不正URLを拒否する
- [x] Protocol Versionと既存結果の受信境界を明示し、Typecheck、対象Test、`git diff --check`が成功する

## 対象外

- GitHub API実装、Runner実行、Control Plane投影、Web表示

## 実装メモ

C39-D2 attempt-03で、実際の`runner_finalizer_commands.result_payload`にはPR番号があるがURLはないと判明した。Repository名からURLを推測しない。Runnerの`gh pr list`から得る実URLをD5が配送できる契約とし、C39-D2が永続結果から投影する。

## Coordinator Acceptance（attempt-01）

Protocol v2のDraft PR成功CompletionにURLを必須として追加し、HTTPS・Credentialなし・Query/Fragmentなし・PR番号一致をParseで確認する。v1のCommand／Result／配送要求は受信境界で拒否する。COMMIT／PUSH／SAFE_STOPPEDの形は維持し、URLのParse・Serializeと拒否例をTestで確認した。WorkerのTypecheck、Protocol Test 60件、Pack Dry Run、差分検査が成功。Runner D5とControl Plane D6／D2の接続は各子Ticketで確認する。

受入済み差分を最新main由来のProtocol PR #9 BranchへCommit `292ec01`として載せ、通常Pushした。PR Branch上の`npm test`は70件成功し、mainとの差分は契約とTestの2 Pathだけ。PR #9の`protocol` CIも成功した。Mergeは行っていない。
