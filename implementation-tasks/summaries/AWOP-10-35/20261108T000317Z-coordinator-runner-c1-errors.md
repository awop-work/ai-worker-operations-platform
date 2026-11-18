# Runnerリアルタイム検証Fixtureのエラー整理

- Worker: Coordinator
- Outcome: partial（直接反映。実Native・最終横断検証は未了）
- Execution Repository: runner
- Updated At: 2026-11-08T00:03:17Z

リアルタイムRunner検証Fixtureの独自エラーFactoryと型判定を取り除き、通常のErrorを直接使う形にした。制御された異常終了と外部Entrypointの失敗は、各Fixture内のError参照で区別する。既存の安全な失敗メッセージと後始末を維持した。

## 変更Path

- `tests/fixtures/awop-05-10-c1-realtime-runner/index.ts`
- `tests/fixtures/awop-05-10-c1-realtime-runner/spoofed-entrypoint.ts`
- `tests/integration/awop-05-10-c1-realtime-runner.test.ts`
- `tests/integration/awop-05-11-c6-macos-task-boundary.test.ts`

## 検証

- C1対象4件と他Fixtureの識別確認1件が変更前後とも成功した。対象外のNative実機テストは実行していない。
- 外部Entrypointが制御された終了と同じ文言のErrorを返しても、成功扱いせず安全な失敗に変換し、Fixtureが後始末されることを確認した。
- Runner製品・テストの型検査が成功した。反映前の入力と検証Snapshot、反映後のファイルと候補が一致し、`git diff --check`が成功した。

## Follow-up

- 実Native・実Git、実DB、Browserを含む最終横断検証は残るコード変更の後にまとめて実施する。
