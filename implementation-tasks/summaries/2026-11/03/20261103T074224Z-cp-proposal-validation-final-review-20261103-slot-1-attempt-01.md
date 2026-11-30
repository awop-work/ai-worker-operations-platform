# cp-proposal-validation-final-review-20261103 実行Summary

- Task: cp-proposal-validation-final-review-20261103
- Worker: slot-1
- Attempt: 3e2acfed-8931-4e5e-bf6e-0dcdf38f0a99
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T07:42:24.867Z

## 実行結果

読み取り専用レビューの結果、既存ファクトリの安全側の既定動作が変わった点と、不要な例外の再生成が残る点を確認した。テスト実行と指定範囲外の呼び出し元の確認は行っていない。

## 変更Path

- なし

## 検証

- git diff および git show HEAD による指定範囲の静的照合: 実施。テスト、DB、外部サービスへの接続は契約に従い未実施。

## Findings

- 報告（未検証）: [P1] src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration.ts:127 — 既存の createWorkerTaskProposalIntegration は以前 production と requireDurableReservation を強制していたが、現在は options をそのまま渡す。引数なしの呼び出しでは integration-runtime.ts:211-237 がメモリ内 reservation にフォールバックし、production に必要な handoff も強制されない。既存の production 呼び出し元がこのファクトリを使い続けると、永続的な重複防止と handoff の保証が失われる。現在の production composition は専用ファクトリを使っているが、指定範囲外の呼び出し元は未確認。既存ファクトリの安全側の動作を維持するか、すべての呼び出し元の移行を確認する必要がある。
- 報告（未検証）: [P2] src/control-server/workflow/implementation-worker-result/implementation-worker-result-contract.ts:272 — read は不正な descriptor に対して生成した Error を直後の catch で捕捉して再生成し、さらに外側の検証境界でも再生成する。arrayItems:305-316 と supervisor-proposal-contract.ts:765-770 にも同様の経路がある。最終的な例外は安全な固定メッセージだが、不要なネストした例外をなくす受入条件は満たしていない。検査を try の外に出すなどして、中間の再生成を取り除ける。

## Follow-up

- 観察事実: 削除された clarifying-contract.ts と task-contract-schema.ts は、HEAD でそれぞれ @awop/protocol/runner-api の同名パーサーを再エクスポートしていた。現在の proposal contract と child-task-replan-production-state も同じ entrypoint を参照し、Protocol の runner-api/index.ts は対応する実装を公開している。
- 観察事実: proposal と worker result の公開検証境界は例外を固定メッセージの native Error に置き換える。scope と trace の拒否条件は差分上維持され、対応するテストも拒否を期待している。既存の成功ケースもテストに残るが、実行結果は未確認。
- 未解決: 指定範囲外の呼び出し元、Protocol の実際のインストール済みバージョンとの一致、および実行時の回帰は、このレビューでは確認していない。
