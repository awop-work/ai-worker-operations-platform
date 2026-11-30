# rust-p1-legacy-verification 実行Summary

- Task: rust-p1-legacy-verification
- Worker: slot-1
- Attempt: a04e92ba-853e-4791-8118-1771a847f76e
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-22T23:15:19.411Z

## 実行結果

固定SHA 11c5bc6ea5aac5b6b335536417daa01259e966be の隔離コピーで、旧TypeScript版の比較基準を確認しました。指定の既存5スイートは合計44件が成功し、失敗・skipは0件でした。

## 変更Path

- なし

## 検証

- git archive 11c5bc6ea5aac5b6b335536417daa01259e966be: 固定コミットを一時ディレクトリに展開。既存のProtocol node_modulesを参照。
- ./node_modules/.bin/tsc --version: Version 6.0.3
- ./node_modules/.bin/tsc -p tsconfig.json: 成功、終了コード0。
- node --test --experimental-strip-types tests/operation-identity.test.ts tests/result-event-delivery.test.ts tests/task-worktree-identity.test.ts tests/project-removal-contract.test.ts tests/internal-api-contract.test.ts: 成功、44 pass、0 fail、0 skipped、0 cancelled。
- git status --short および git diff --binary HEAD（指定のread scope）: 試験前後とも対象範囲に未コミット差分なし。diffのSHA-256も一致。

## Findings

- 報告（未検証）: 対象はProtocolのcommon、browser-api、runner-apiおよび既存legacy exportを含む固定コミットの契約。指定5スイート以外、Consumer側の統合、DBやサービスは検証していません。

## Follow-up

- なし
