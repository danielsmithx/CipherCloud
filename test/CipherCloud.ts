import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { expect } from "chai";
import { Wallet } from "ethers";
import { ethers, fhevm } from "hardhat";
import { CipherCloud, CipherCloud__factory } from "../types";

type Signers = {
  sender: HardhatEthersSigner;
  recipient: HardhatEthersSigner;
  observer: HardhatEthersSigner;
};

async function deployFixture() {
  const factory = (await ethers.getContractFactory("CipherCloud")) as CipherCloud__factory;
  const cipherCloudContract = (await factory.deploy()) as CipherCloud;
  const cipherCloudContractAddress = await cipherCloudContract.getAddress();

  return { cipherCloudContract, cipherCloudContractAddress };
}

describe("CipherCloud", function () {
  let signers: Signers;
  let cipherCloudContract: CipherCloud;
  let cipherCloudContractAddress: string;

  before(async function () {
    const ethSigners: HardhatEthersSigner[] = await ethers.getSigners();
    signers = { sender: ethSigners[0], recipient: ethSigners[1], observer: ethSigners[2] };
  });

  beforeEach(async function () {
    if (!fhevm.isMock) {
      console.warn(`This hardhat test suite cannot run on Sepolia Testnet`);
      this.skip();
    }

    ({ cipherCloudContract, cipherCloudContractAddress } = await deployFixture());
  });

  it("starts with an empty inbox", async function () {
    const messageCount = await cipherCloudContract.getMessageCount(signers.recipient.address);
    expect(messageCount).to.eq(0);
  });

  it("stores encrypted messages and allows recipients to decrypt the key", async function () {
    const payload = "cipher-cloud-message";
    const ephemeralAddress = Wallet.createRandom().address;

    const encryptedKey = await fhevm
      .createEncryptedInput(cipherCloudContractAddress, signers.sender.address)
      .addAddress(ephemeralAddress)
      .encrypt();

    const tx = await cipherCloudContract
      .connect(signers.sender)
      .sendMessage(
        signers.recipient.address,
        payload,
        encryptedKey.handles[0],
        encryptedKey.inputProof,
      );
    await tx.wait();

    const countAfter = await cipherCloudContract.getMessageCount(signers.recipient.address);
    expect(countAfter).to.eq(1);

    const stored = await cipherCloudContract.getMessage(signers.recipient.address, 0);
    expect(stored.sender).to.eq(signers.sender.address);
    expect(stored.recipient).to.eq(signers.recipient.address);
    expect(stored.ciphertext).to.eq(payload);

    const clearKey = await fhevm.userDecryptEaddress(
      stored.encryptedEphemeralAddress,
      cipherCloudContractAddress,
      signers.recipient,
    );
    expect(clearKey.toLowerCase()).to.eq(ephemeralAddress.toLowerCase());
  });

  it("reverts when requesting an out of range message", async function () {
    await expect(cipherCloudContract.getMessage(signers.recipient.address, 0)).to.be.revertedWith(
      "Invalid message index",
    );
  });
});
