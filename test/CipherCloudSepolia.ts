import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { expect } from "chai";
import { Wallet } from "ethers";
import { deployments, ethers, fhevm } from "hardhat";

import { CipherCloud } from "../types";

type Signers = {
  user: HardhatEthersSigner;
};

describe("CipherCloudSepolia", function () {
  let signers: Signers;
  let cipherCloudContract: CipherCloud;
  let cipherCloudContractAddress: string;
  let step: number;
  let steps: number;

  function progress(message: string) {
    console.log(`${++step}/${steps} ${message}`);
  }

  before(async function () {
    if (fhevm.isMock) {
      console.warn(`This hardhat test suite can only run on Sepolia Testnet`);
      this.skip();
    }

    try {
      const deployment = await deployments.get("CipherCloud");
      cipherCloudContractAddress = deployment.address;
      cipherCloudContract = await ethers.getContractAt("CipherCloud", deployment.address);
    } catch (e) {
      (e as Error).message += ". Call 'npx hardhat deploy --network sepolia'";
      throw e;
    }

    const ethSigners: HardhatEthersSigner[] = await ethers.getSigners();
    signers = { user: ethSigners[0] };
  });

  beforeEach(async () => {
    step = 0;
    steps = 0;
  });

  it("sends and decrypts a message key on Sepolia", async function () {
    steps = 8;
    this.timeout(4 * 60000);

    const initialCount = await cipherCloudContract.getMessageCount(signers.user.address);
    progress(`Initial messages: ${initialCount}`);

    const ephemeralAddress = Wallet.createRandom().address;

    progress(`Encrypting ephemeral address ${ephemeralAddress}...`);
    const encryptedKey = await fhevm
      .createEncryptedInput(cipherCloudContractAddress, signers.user.address)
      .addAddress(ephemeralAddress)
      .encrypt();

    progress(`Sending message to self...`);
    const tx = await cipherCloudContract
      .connect(signers.user)
      .sendMessage(
        signers.user.address,
        "sepolia-ciphercloud",
        encryptedKey.handles[0],
        encryptedKey.inputProof,
      );
    await tx.wait();

    progress(`Reading count...`);
    const countAfter = await cipherCloudContract.getMessageCount(signers.user.address);
    expect(countAfter).to.eq(initialCount + 1n);

    const messageIndex = Number(countAfter - 1n);
    progress(`Fetching message at index ${messageIndex}...`);
    const stored = await cipherCloudContract.getMessage(signers.user.address, messageIndex);

    progress(`Decrypting stored key...`);
    const clearKey = await fhevm.userDecryptEaddress(
      stored.encryptedEphemeralAddress,
      cipherCloudContractAddress,
      signers.user,
    );

    progress(`Clear key obtained: ${clearKey}`);
    expect(clearKey.toLowerCase()).to.eq(ephemeralAddress.toLowerCase());
  });
});
