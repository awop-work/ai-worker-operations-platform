# C6 実環境テストのローカル準備

- Worker: coordinator
- Attempt: 手動検証
- Outcome: partial
- Execution Repository: runner、control-plane
- Updated At: 2026-11-18T05:23:25Z

## 実行結果

[現行 Runner のビルド](20261118T014022Z-coordinator-runner-unsigned-current.md)を隔離先にコピーし、既存の Developer ID と対応するプロビジョニングプロファイルでテスト用に署名した。同じビルドに含まれる VM ホストを取り出し、仮想化権限を付けて署名した。Runner のテスト用ソースからゲスト内エージェントをビルドし、LaunchDaemon 設定と専用 VM の機種・識別データを用意した。

## 変更Path

- 製品ソースの変更なし。今回の準備物は共通基盤の作業領域に保存した。

## 検証

- Runner は署名時の環境で `codesign --verify --deep --strict` が成功。アプリと内蔵 Bridge の識別子、プロファイル、キーチェーン権限が現行の署名要件を満たした。通常の作業サンドボックスでは Runner の署名再検証時に証明書の信頼評価に失敗した。
- VM ホストは `codesign --verify --strict` が成功。仮想化権限が有効であることを確認した。ゲスト内エージェントと VM ホストはともに arm64。LaunchDaemon 設定の `plutil -lint` は成功した。
- 配布用の公証および現行版の [C6 実環境テスト](../../../../05-local-runner/tickets/AWOP-05-11-C6-live-three-repository-gate.md)は未実行。

## Findings

- 既存の C6 専用 macOS VM には保存された実行状態がある。正常停止したディスクとゲスト内エージェントの状態は未確認。確認したローカル範囲に macOS 復元イメージはなかった。

## Follow-up

- 対応する macOS 復元イメージを用意し、専用ゲストのエージェントを確認して正常停止した状態から使い捨てのゲストを作成し、現行版の C6 実環境テストを実行する。
