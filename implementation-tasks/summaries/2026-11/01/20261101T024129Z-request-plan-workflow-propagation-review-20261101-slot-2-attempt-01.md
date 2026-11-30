# request-plan-workflow-propagation-review-20261101 実行Summary

- Task: request-plan-workflow-propagation-review-20261101
- Worker: slot-2
- Attempt: dbbded1c-d56a-4752-b42e-52bf762c2a1c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T02:41:29.518Z

## 実行結果

Version 2の追加assertionはworkflowSource全体または各フィールドの一律の欠落を検出し、既存assertionも維持しています。一方、restore generationの誤った固定値と初回呼び出しだけの欠落には検出漏れがあります。productionの4ファイルのpatchはversion 1とbyte-identicalです。

## 変更Path

- なし

## 検証

- 指定manifest・version 1／version 2 patchおよびversion 2候補ファイルのSHA-256確認: 指定された3つのハッシュと候補6ファイルのmanifest afterハッシュが一致。
- version 1とversion 2のpatchをファイル単位でbyte比較: production 4ファイルとintegration testの差分は同一。unit testの差分のみ異なる。
- 対象コード、候補、先行レビュー、関連要件と指定skillsの静的照合: 実施。契約に従いテスト、DB、ネットワークは使用していない。

## Findings

- 報告（未検証）: 観察: version 2のtests/unit/awop-09-21-c2-request-plan-control.test.ts:609付近と:681付近では、repository.createに渡されたworkflowSourceを保存し、requesterUserId、restoreGeneration、proposalをdeepEqualで比較する。各フィールドを両呼び出しで省略する回帰は失敗する。version 1にはこの比較がなかった。現行request-plan-control.ts:1926付近のsource構築とも対応する。
- 報告（未検証）: 観察: 既存の非workflowのCREATED、REPLAY、create回数、stale拒否のassertionは削除・変更されていない。追加ケースはcreateWithReplayのないstubを使うため、現行実装のようにそのポートを必須とする回帰も検出する。
- 報告（未検証）: 残る具体的なテスト不足: tests/unit/awop-09-21-c2-request-plan-control.test.ts:670付近のrestoreGenerationは0で、期待値も0のため、入力値を無視して常に0を渡す回帰は通る。非ゼロ値を入力し、その値を期待することを提案する。
- 報告（未検証）: 残る具体的なテスト不足: receivedWorkflowSourceは2回目のcreateで上書きされ、最後に1回だけ検証される。初回だけsourceやそのフィールドを欠落させ、再送時には正しく渡す回帰は通る。各呼び出しの引数を配列に保存して両方を確認するか、各呼び出し直後に確認することを提案する。
- 報告（未検証）: 制約: stubは実DBの再送、現在のMembership確認、transaction原子性を証明しない。requirements/03-request-contract.md:96は現在のMembership等の検査を、requirements/10-deployment-and-quality.md:112は再送による重複防止を要求する。これらの実行検証は未実施。
- 報告（未検証）: 保守性: 追加assertionは既存ケースの責務内に収まっており、今回の増分だけを理由としたファイル分割の必要性は確認されない。差分上、旧createWithReplayと通知callbackは整理されているが、範囲外の動的利用は確認していない。

## Follow-up

- 非ゼロのrestoreGenerationと両create呼び出しのworkflowSourceを既存unit testで検証する。
- 許可された環境で対象テストと必要なDB・認可・transaction検証を実行する。
