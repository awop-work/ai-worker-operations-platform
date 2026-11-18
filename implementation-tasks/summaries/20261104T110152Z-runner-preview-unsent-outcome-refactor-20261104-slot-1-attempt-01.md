# runner-preview-unsent-outcome-refactor-20261104 実行Summary

- Task: runner-preview-unsent-outcome-refactor-20261104
- Worker: slot-1
- Attempt: b2a98ce4-815e-4ea4-98d3-d77d428f1c0d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-04T11:01:52.592Z

## 実行結果

Preview の Error registry を削除し、実 Composition が発行した接続で transport の未設定を明示的に判定するよう変更しました。任意 sender の例外と配信不確定は UNKNOWN のまま扱います。直接接続の検証は成功しましたが、ラップされた Composition には互換性の差が残ります。

## 変更Path

- src/artifacts/artifact-preview-share.ts
- src/artifacts/artifact-secret-composition.ts
- tests/unit/awop-09-09-secret-scanner-composition.test.ts

## 検証

- npm run typecheck: 成功。
- ./node_modules/.bin/tsc -p tsconfig.test.json --outDir [local path omitted] 成功。
- node --test [local path omitted] [local path omitted] [local path omitted] 116 件成功。途中の実行では追加テストの repositoryId 未設定により 2 件失敗し、fixture 修正後に全件成功しました。
- node --test --test-name-pattern='Artifact HTTP .* preserves delivery certainty across retries|aborting an in-flight Artifact HTTP request leaves delivery unknown' [local path omitted] 対象の fake transport テスト 11 件成功。
- git diff --check -- src/artifacts/artifact-preview-share.ts src/artifacts/artifact-secret-composition.ts tests/unit/awop-09-09-secret-scanner-composition.test.ts: 成功。

## Findings

- 報告（未検証）: Composition を別オブジェクトでラップして Preview に渡した場合、専用接続として識別されません。そのため、送信中に transport が未設定になった場合は未送信ではなく配信不明として扱われ、復旧後の再試行が抑止されます。指定された読み取り範囲では、そのラップ利用の有無を確定できませんでした。
- 報告（未検証）: 副作用を持ち得る getter、Proxy、または非プレーン transport のメソッド不在は、未送信を証明できないため配信不明として扱います。
- 報告（未検証）: 既存の未コミット変更は保持しました。実ネットワーク、ソケット、Native の検証は指定どおり実行していません。

## Follow-up

- 指定範囲外を含む Preview と Composition の直接・ラップ利用者を確認し、ラップ利用時の互換性を要件と照合してください。
