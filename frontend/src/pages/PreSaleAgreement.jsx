import React from 'react';
import { useTranslation } from 'react-i18next';
import SEO from '../components/SEO'
import LegalLayout from '../components/LegalLayout';

function PreSaleAgreement() {
  const { t } = useTranslation();

  return (
    <>
      <SEO
        title={t('preSaleAgreementPage.title')}
        description={t('preSaleAgreementPage.introText1')}
      />
      <LegalLayout title={t('preSaleAgreementPage.title')}>
          <p>
            {t('preSaleAgreementPage.introText1')}
          </p>
          <p>
            {t('preSaleAgreementPage.introText2')}
          </p>

          <section>
            <h2>{t('preSaleAgreementPage.roleTitle')}</h2>
            <p>
              {t('preSaleAgreementPage.roleText1')}
            </p>
            <p>
              {t('preSaleAgreementPage.roleText2')}
            </p>
            <p>
              {t('preSaleAgreementPage.roleText3')}
            </p>
          </section>

          <section>
            <h2>{t('preSaleAgreementPage.paymentTitle')}</h2>
            <p>{t('preSaleAgreementPage.paymentText1')}</p>
            <p>
              <strong>a)</strong> {t('preSaleAgreementPage.paymentSubTitle1')}
            </p>
            <p>
              <strong>b)</strong> {t('preSaleAgreementPage.paymentSubTitle2')}
            </p>
            <p>
              {t('preSaleAgreementPage.paymentText2')}
            </p>
          </section>

          <section>
            <h2>{t('preSaleAgreementPage.confirmationTitle')}</h2>
            <p>
              {t('preSaleAgreementPage.confirmationText1')}
            </p>
            <p>
              {t('preSaleAgreementPage.confirmationText2')}
            </p>
          </section>

          <section>
            <h2>{t('preSaleAgreementPage.cancellationTitle')}</h2>
            <p>{t('preSaleAgreementPage.cancellationText1')}</p>
            <ul>
              <li>
                {t('preSaleAgreementPage.cancellationList1')}
              </li>
              <li>
                {t('preSaleAgreementPage.cancellationList2')}
              </li>
              <li>
                {t('preSaleAgreementPage.cancellationList3')}
              </li>
              <li>
                {t('preSaleAgreementPage.cancellationList4')}
              </li>
              <li>
                {t('preSaleAgreementPage.cancellationList5')}
              </li>
            </ul>
          </section>

          <section>
            <h2>{t('preSaleAgreementPage.changesTitle')}</h2>
            <p>
              {t('preSaleAgreementPage.changesText1')}
            </p>
            <p>
              {t('preSaleAgreementPage.changesText2')}
            </p>
          </section>

          <section>
            <h2>{t('preSaleAgreementPage.deliveryTitle')}</h2>
            <p>
              {t('preSaleAgreementPage.deliveryText1')}
            </p>
            <p>
              {t('preSaleAgreementPage.deliveryText2')}
            </p>
          </section>

          <section>
            <h2>{t('preSaleAgreementPage.liabilityTitle')}</h2>
            <p>{t('preSaleAgreementPage.liabilityText1')}</p>
            <ul>
              <li>{t('preSaleAgreementPage.liabilityList1')}</li>
              <li>{t('preSaleAgreementPage.liabilityList2')}</li>
              <li>{t('preSaleAgreementPage.liabilityList3')}</li>
              <li>{t('preSaleAgreementPage.liabilityList4')}</li>
              <li>{t('preSaleAgreementPage.liabilityList5')}</li>
            </ul>
            <p>
              {t('preSaleAgreementPage.liabilityText2')}
            </p>
          </section>

          <section>
            <h2>{t('preSaleAgreementPage.responsibilitiesTitle')}</h2>
            <p>
              {t('preSaleAgreementPage.responsibilitiesText1')}
            </p>
            <p>
              {t('preSaleAgreementPage.responsibilitiesText2')}
            </p>
          </section>

          <section>
            <h2>{t('preSaleAgreementPage.governingTitle')}</h2>
            <p>
              {t('preSaleAgreementPage.governingText1')}
            </p>
          </section>

          <section>
            <h2>{t('preSaleAgreementPage.finalTitle')}</h2>
            <p>
              {t('preSaleAgreementPage.finalText1')}
            </p>
            <p>
              {t('preSaleAgreementPage.finalText2')}
            </p>
          </section>
      </LegalLayout>
    </>
  )
}

export default PreSaleAgreement
